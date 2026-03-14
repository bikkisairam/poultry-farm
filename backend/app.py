from flask import Flask, request, jsonify, send_file, send_from_directory
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from datetime import datetime, date
import io
import os
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.units import cm
from reportlab.lib.enums import TA_CENTER

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.environ.get('DATA_DIR', BASE_DIR)
FRONTEND_DIR = os.path.join(BASE_DIR, '..', 'frontend', 'dist')

app = Flask(__name__, static_folder=None)
CORS(app)
app.config['SQLALCHEMY_DATABASE_URI'] = f"sqlite:///{os.path.join(DATA_DIR, 'farm.db')}"
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)


class Buyer(db.Model):
    __tablename__ = 'buyers'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20), default='')
    truck_number = db.Column(db.String(50), default='')

    def to_dict(self):
        return {'id': self.id, 'name': self.name, 'phone': self.phone, 'truck_number': self.truck_number}


class Transaction(db.Model):
    __tablename__ = 'transactions'
    id = db.Column(db.Integer, primary_key=True)
    buyer_id = db.Column(db.Integer, db.ForeignKey('buyers.id'), nullable=False)
    date = db.Column(db.String(20), nullable=False)
    time = db.Column(db.String(20), nullable=False)
    price_per_kg = db.Column(db.Float, nullable=False)
    total_boxes = db.Column(db.Integer, default=0)
    total_chickens = db.Column(db.Integer, default=0)
    total_weight = db.Column(db.Float, default=0.0)
    total_amount = db.Column(db.Float, default=0.0)
    buyer = db.relationship('Buyer', backref='transactions')
    boxes = db.relationship('Box', backref='transaction', lazy=True, order_by='Box.box_number')

    def to_dict(self, include_boxes=False):
        d = {
            'id': self.id,
            'buyer_id': self.buyer_id,
            'buyer_name': self.buyer.name if self.buyer else '',
            'buyer_phone': self.buyer.phone if self.buyer else '',
            'truck_number': self.buyer.truck_number if self.buyer else '',
            'date': self.date,
            'time': self.time,
            'price_per_kg': self.price_per_kg,
            'total_boxes': self.total_boxes,
            'total_chickens': self.total_chickens,
            'total_weight': self.total_weight,
            'total_amount': self.total_amount,
        }
        if include_boxes:
            d['boxes'] = [b.to_dict() for b in self.boxes]
        return d


class Box(db.Model):
    __tablename__ = 'boxes'
    id = db.Column(db.Integer, primary_key=True)
    transaction_id = db.Column(db.Integer, db.ForeignKey('transactions.id'), nullable=False)
    box_number = db.Column(db.Integer, nullable=False)
    chicken_count = db.Column(db.Integer, nullable=False)
    weight = db.Column(db.Float, nullable=False)

    def to_dict(self):
        return {'id': self.id, 'box_number': self.box_number, 'chicken_count': self.chicken_count, 'weight': self.weight}


with app.app_context():
    db.create_all()


@app.route('/api/dashboard', methods=['GET'])
def dashboard():
    today = date.today().isoformat()
    today_txs = Transaction.query.filter_by(date=today).all()
    return jsonify({
        'today': {
            'total_chickens': sum(t.total_chickens for t in today_txs),
            'total_weight': round(sum(t.total_weight for t in today_txs), 2),
            'total_revenue': round(sum(t.total_amount for t in today_txs), 2),
            'transaction_count': len(today_txs),
        },
        'recent_transactions': [t.to_dict() for t in Transaction.query.order_by(Transaction.id.desc()).limit(10).all()],
    })


@app.route('/api/buyers', methods=['GET'])
def get_buyers():
    q = request.args.get('q', '')
    query = Buyer.query
    if q:
        query = query.filter(Buyer.name.ilike(f'%{q}%'))
    return jsonify([b.to_dict() for b in query.order_by(Buyer.name).all()])


@app.route('/api/buyers', methods=['POST'])
def create_buyer():
    data = request.json
    buyer = Buyer(name=data['name'], phone=data.get('phone', ''), truck_number=data.get('truck_number', ''))
    db.session.add(buyer)
    db.session.commit()
    return jsonify(buyer.to_dict()), 201


@app.route('/api/transactions', methods=['GET'])
def get_transactions():
    txs = Transaction.query.order_by(Transaction.id.desc()).limit(50).all()
    return jsonify([t.to_dict() for t in txs])


@app.route('/api/transactions', methods=['POST'])
def create_transaction():
    data = request.json
    buyer_data = data['buyer']
    buyer = Buyer.query.filter_by(name=buyer_data['name'], truck_number=buyer_data.get('truck_number', '')).first()
    if buyer:
        buyer.phone = buyer_data.get('phone', buyer.phone)
    else:
        buyer = Buyer(name=buyer_data['name'], phone=buyer_data.get('phone', ''), truck_number=buyer_data.get('truck_number', ''))
        db.session.add(buyer)
        db.session.flush()

    boxes_data = data.get('boxes', [])
    total_weight = round(sum(b['weight'] for b in boxes_data), 2)
    price_per_kg = float(data['price_per_kg'])

    now = datetime.now()
    tx = Transaction(
        buyer_id=buyer.id,
        date=now.strftime('%Y-%m-%d'),
        time=now.strftime('%H:%M:%S'),
        price_per_kg=price_per_kg,
        total_boxes=len(boxes_data),
        total_chickens=sum(b['chicken_count'] for b in boxes_data),
        total_weight=total_weight,
        total_amount=round(total_weight * price_per_kg, 2),
    )
    db.session.add(tx)
    db.session.flush()

    for i, b in enumerate(boxes_data, 1):
        db.session.add(Box(transaction_id=tx.id, box_number=i, chicken_count=b['chicken_count'], weight=float(b['weight'])))

    db.session.commit()
    return jsonify(tx.to_dict(include_boxes=True)), 201


@app.route('/api/transactions/<int:tx_id>', methods=['GET'])
def get_transaction(tx_id):
    tx = Transaction.query.get_or_404(tx_id)
    return jsonify(tx.to_dict(include_boxes=True))


@app.route('/api/transactions/<int:tx_id>/pdf', methods=['GET'])
def generate_pdf(tx_id):
    tx = Transaction.query.get_or_404(tx_id)
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=2*cm, leftMargin=2*cm, topMargin=2*cm, bottomMargin=2*cm)
    styles = getSampleStyleSheet()
    story = []

    title_s = ParagraphStyle('T', parent=styles['Title'], fontSize=18, textColor=colors.HexColor('#1a3a6b'), spaceAfter=4, alignment=TA_CENTER)
    sub_s = ParagraphStyle('S', parent=styles['Normal'], fontSize=11, alignment=TA_CENTER, textColor=colors.HexColor('#555'), spaceAfter=10)
    body_s = ParagraphStyle('B', parent=styles['Normal'], fontSize=11, spaceAfter=5)
    footer_s = ParagraphStyle('F', parent=styles['Normal'], fontSize=9, alignment=TA_CENTER, textColor=colors.grey)

    story.append(Paragraph("Green Valley Poultry Farm", title_s))
    story.append(Paragraph("Chicken Loading Receipt", sub_s))
    story.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor('#1a3a6b')))
    story.append(Spacer(1, 0.3*cm))
    story.append(Paragraph(f"<b>Receipt No:</b> TXN-{tx.id:04d}", body_s))
    story.append(Paragraph(f"<b>Date:</b> {tx.date}     <b>Time:</b> {tx.time}", body_s))
    story.append(Paragraph(f"<b>Buyer:</b> {tx.buyer.name}", body_s))
    story.append(Paragraph(f"<b>Phone:</b> {tx.buyer.phone or '-'}", body_s))
    story.append(Paragraph(f"<b>Truck No:</b> {tx.buyer.truck_number or '-'}", body_s))
    story.append(Paragraph(f"<b>Price per Kg:</b> Rs. {tx.price_per_kg:.2f}", body_s))
    story.append(Spacer(1, 0.4*cm))

    box_data = [['Box No.', 'Chickens', 'Weight (Kg)']]
    for box in tx.boxes:
        box_data.append([str(box.box_number), str(box.chicken_count), f"{box.weight:.2f}"])

    box_table = Table(box_data, colWidths=[4*cm, 6*cm, 6*cm])
    box_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1a3a6b')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 11),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -1), 10),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.HexColor('#EAF2FB'), colors.white]),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#AED6F1')),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(box_table)
    story.append(Spacer(1, 0.5*cm))

    totals = [
        ['Total Boxes', str(tx.total_boxes)],
        ['Total Chickens', str(tx.total_chickens)],
        ['Total Weight', f"{tx.total_weight:.2f} Kg"],
        ['Price per Kg', f"Rs. {tx.price_per_kg:.2f}"],
        ['TOTAL AMOUNT', f"Rs. {tx.total_amount:.2f}"],
    ]
    totals_table = Table(totals, colWidths=[9*cm, 7*cm])
    totals_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (-1, -2), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -2), 11),
        ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, -1), (-1, -1), 13),
        ('BACKGROUND', (0, -1), (-1, -1), colors.HexColor('#1a3a6b')),
        ('TEXTCOLOR', (0, -1), (-1, -1), colors.white),
        ('ALIGN', (1, 0), (1, -1), 'RIGHT'),
        ('ROWBACKGROUNDS', (0, 0), (-1, -2), [colors.HexColor('#EAF2FB'), colors.white]),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#AED6F1')),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 10),
        ('RIGHTPADDING', (0, 0), (-1, -1), 10),
    ]))
    story.append(totals_table)
    story.append(Spacer(1, 1*cm))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.grey))
    story.append(Spacer(1, 0.2*cm))
    story.append(Paragraph("Thank you for your business!", footer_s))

    doc.build(story)
    buffer.seek(0)
    return send_file(buffer, mimetype='application/pdf', as_attachment=True, download_name=f'receipt_TXN{tx.id:04d}_{tx.date}.pdf')


# Serve React frontend (production build)
@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_react(path):
    if path and os.path.exists(os.path.join(FRONTEND_DIR, path)):
        return send_from_directory(FRONTEND_DIR, path)
    return send_from_directory(FRONTEND_DIR, 'index.html')


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=False)
