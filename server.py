import os
import csv
import sqlite3
import random
from datetime import datetime, timedelta
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

app = Flask(__name__, static_folder='.')
CORS(app)

DATABASE = 'retail.db'

def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Reads products.csv, customers.csv, transactions.csv and seeds the database."""
    conn = get_db()
    cursor = conn.cursor()

    # 1. Create tables
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS products (
        Product_ID TEXT PRIMARY KEY,
        Product_Name TEXT NOT NULL,
        Category TEXT NOT NULL,
        Sub_Category TEXT NOT NULL,
        Brand TEXT NOT NULL,
        Cost REAL NOT NULL,
        Selling_Price REAL NOT NULL
    )
    ''')

    cursor.execute('''
    CREATE TABLE IF NOT EXISTS customers (
        Customer_ID TEXT PRIMARY KEY,
        Customer_Name TEXT NOT NULL,
        Gender TEXT NOT NULL,
        Age INTEGER NOT NULL,
        Region TEXT NOT NULL,
        Signup_Date TEXT NOT NULL,
        Segment TEXT NOT NULL
    )
    ''')

    cursor.execute('''
    CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        Transaction_ID TEXT NOT NULL,
        Customer_ID TEXT NOT NULL,
        Product_ID TEXT NOT NULL,
        Product_Name TEXT NOT NULL,
        Category TEXT NOT NULL,
        Quantity INTEGER NOT NULL,
        Unit_Price REAL NOT NULL,
        Revenue REAL NOT NULL,
        Profit REAL NOT NULL,
        Transaction_Date TEXT NOT NULL,
        Store_Location TEXT NOT NULL,
        Sales_Channel TEXT NOT NULL,
        FOREIGN KEY(Customer_ID) REFERENCES customers(Customer_ID),
        FOREIGN KEY(Product_ID) REFERENCES products(Product_ID)
    )
    ''')

    conn.commit()

    # 2. Seed tables from CSV files
    cursor.execute("SELECT COUNT(*) FROM products")
    if cursor.fetchone()[0] == 0:
        print("Loading products.csv into SQLite...")
        with open('products.csv', 'r') as f:
            reader = csv.DictReader(f)
            for row in reader:
                cursor.execute("INSERT INTO products VALUES (?, ?, ?, ?, ?, ?, ?)",
                               (row['Product_ID'], row['Product_Name'], row['Category'], 
                                row['Sub_Category'], row['Brand'], float(row['Cost']), float(row['Selling_Price'])))

        print("Loading customers.csv into SQLite...")
        with open('customers.csv', 'r') as f:
            reader = csv.DictReader(f)
            for row in reader:
                cursor.execute("INSERT INTO customers VALUES (?, ?, ?, ?, ?, ?, ?)",
                               (row['Customer_ID'], row['Customer_Name'], row['Gender'], 
                                int(row['Age']), row['Region'], row['Signup_Date'], row['Segment']))

        print("Loading transactions.csv into SQLite...")
        with open('transactions.csv', 'r') as f:
            reader = csv.DictReader(f)
            for row in reader:
                cursor.execute("INSERT INTO transactions (Transaction_ID, Customer_ID, Product_ID, Product_Name, Category, Quantity, Unit_Price, Revenue, Profit, Transaction_Date, Store_Location, Sales_Channel) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                               (row['Transaction_ID'], row['Customer_ID'], row['Product_ID'], 
                                row['Product_Name'], row['Category'], int(row['Quantity']), 
                                float(row['Unit_Price']), float(row['Revenue']), float(row['Profit']), 
                                row['Transaction_Date'], row['Store_Location'], row['Sales_Channel']))
        conn.commit()
        print("Database loaded successfully.")
    
    conn.close()

# Association Mining Logic
def mine_rules(min_support, min_confidence):
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("SELECT Transaction_ID, Product_Name FROM transactions")
    rows = cursor.fetchall()
    
    baskets = {}
    for r in rows:
        baskets.setdefault(r['Transaction_ID'], []).append(r['Product_Name'])
        
    transactions = [set(items) for items in baskets.values()]
    N = len(transactions)
    if N == 0:
        conn.close()
        return []

    item_counts = {}
    for t in transactions:
        for item in t:
            item_counts[item] = item_counts.get(item, 0) + 1
            
    freq_1 = {item: count / N for item, count in item_counts.items() if count / N >= min_support}

    pair_counts = {}
    for t in transactions:
        freq_items = [item for item in t if item in freq_1]
        freq_items.sort()
        for i in range(len(freq_items)):
            for j in range(i + 1, len(freq_items)):
                pair = (freq_items[i], freq_items[j])
                pair_counts[pair] = pair_counts.get(pair, 0) + 1

    freq_2 = {pair: count / N for pair, count in pair_counts.items() if count / N >= min_support}

    rules = []
    for (itemA, itemB), support in freq_2.items():
        supportA = freq_1[itemA]
        supportB = freq_1[itemB]
        
        # Rule A -> B
        confAB = support / supportA
        if confAB >= min_confidence:
            liftAB = confAB / supportB
            convAB = (1 - supportB) / (1 - confAB + 1e-7)
            # Affinity Score: weighted combo of support, confidence, lift (scaled)
            affinityAB = min(100, int((support * 100 * 0.2) + (confAB * 100 * 0.4) + (min(liftAB / 5.0, 1.0) * 100 * 0.4)))
            affinity_class = "Very Strong" if affinityAB >= 90 else "Strong" if affinityAB >= 75 else "Moderate" if affinityAB >= 50 else "Weak"
            rules.append({
                'antecedent': itemA,
                'consequent': itemB,
                'support': round(support, 4),
                'confidence': round(confAB, 4),
                'lift': round(liftAB, 3),
                'conviction': 99.0 if convAB > 50 else round(convAB, 2),
                'affinity': affinityAB,
                'affinityClass': affinity_class
            })

        # Rule B -> A
        confBA = support / supportB
        if confBA >= min_confidence:
            liftBA = confBA / supportA
            convBA = (1 - supportA) / (1 - confBA + 1e-7)
            affinityBA = min(100, int((support * 100 * 0.2) + (confBA * 100 * 0.4) + (min(liftBA / 5.0, 1.0) * 100 * 0.4)))
            affinity_class = "Very Strong" if affinityBA >= 90 else "Strong" if affinityBA >= 75 else "Moderate" if affinityBA >= 50 else "Weak"
            rules.append({
                'antecedent': itemB,
                'consequent': itemA,
                'support': round(support, 4),
                'confidence': round(confBA, 4),
                'lift': round(liftBA, 3),
                'conviction': 99.0 if convBA > 50 else round(convBA, 2),
                'affinity': affinityBA,
                'affinityClass': affinity_class
            })

    rules.sort(key=lambda r: r['lift'], reverse=True)
    conn.close()
    return rules

# API Endpoints
@app.route('/api/kpis', methods=['GET'])
def get_kpis():
    conn = get_db()
    cursor = conn.cursor()

    # Totals
    cursor.execute("SELECT SUM(Revenue), SUM(Profit), COUNT(DISTINCT Transaction_ID), SUM(Quantity) FROM transactions")
    kpi_res = cursor.fetchone()
    total_rev = kpi_res[0] or 0.0
    total_profit = kpi_res[1] or 0.0
    total_trans = kpi_res[2] or 0
    total_qty = kpi_res[3] or 0

    cursor.execute("SELECT COUNT(DISTINCT Customer_ID) FROM customers")
    total_cust = cursor.fetchone()[0] or 0

    avg_basket_val = total_rev / total_trans if total_trans > 0 else 0
    avg_basket_size = total_qty / total_trans if total_trans > 0 else 0

    # Churn / Retention
    cursor.execute("""
        SELECT COUNT(Customer_ID) FROM (
            SELECT Customer_ID, COUNT(DISTINCT Transaction_ID) AS visits 
            FROM transactions 
            GROUP BY Customer_ID 
            HAVING visits >= 2
        )
    """)
    retained_custs = cursor.fetchone()[0] or 0
    retention_rate = round((retained_custs / total_cust * 100), 1) if total_cust > 0 else 0.0

    # Category Revenue Share
    cursor.execute("SELECT Category, SUM(Revenue) AS sales, SUM(Profit) AS profit FROM transactions GROUP BY Category")
    category_rows = cursor.fetchall()
    category_share = {r['Category']: round(r['sales'], 2) for r in category_rows}

    # Rankings
    cursor.execute("SELECT Product_Name, Category, SUM(Quantity) AS qty, SUM(Revenue) AS rev, SUM(Profit) AS prof FROM transactions GROUP BY Product_ID ORDER BY qty DESC")
    rankings = cursor.fetchall()
    
    most_purchased = [{'name': r['Product_Name'], 'qty': r['qty'], 'category': r['Category']} for r in rankings[:5]]
    least_purchased = [{'name': r['Product_Name'], 'qty': r['qty'], 'category': r['Category']} for r in rankings[-5:]]
    least_purchased.reverse()

    highest_rev = [{'name': r['Product_Name'], 'val': round(r['rev'], 2), 'category': r['Category']} for r in sorted(rankings, key=lambda x: x['rev'], reverse=True)[:5]]
    highest_profit = [{'name': r['Product_Name'], 'val': round(r['prof'], 2), 'category': r['Category']} for r in sorted(rankings, key=lambda x: x['prof'], reverse=True)[:5]]

    # Churn Risk Count
    # High Risk (>90 days), Med Risk (60-90 days), Low Risk
    cursor.execute("""
        SELECT 
            SUM(CASE WHEN recency > 90 THEN 1 ELSE 0 END) AS high,
            SUM(CASE WHEN recency BETWEEN 60 AND 90 THEN 1 ELSE 0 END) AS med,
            SUM(CASE WHEN recency < 60 THEN 1 ELSE 0 END) AS low
        FROM (
            SELECT Customer_ID, JULIANDAY('2026-06-24') - JULIANDAY(MAX(Transaction_Date)) AS recency
            FROM transactions
            GROUP BY Customer_ID
        )
    """)
    churn_res = cursor.fetchone()
    churn_risk = {
        'high': churn_res[0] or 0,
        'medium': churn_res[1] or 0,
        'low': churn_res[2] or 0
    }

    # Sales Channel and Region metrics
    cursor.execute("SELECT Sales_Channel, SUM(Revenue) AS rev FROM transactions GROUP BY Sales_Channel")
    channel_res = {r['Sales_Channel']: round(r['rev'], 2) for r in cursor.fetchall()}

    # Sales Trend over time (monthly)
    cursor.execute("""
        SELECT strftime('%Y-%m', Transaction_Date) AS month_val, SUM(Revenue) AS rev, SUM(Profit) AS prof
        FROM transactions
        GROUP BY month_val
        ORDER BY month_val
    """)
    trend_rows = cursor.fetchall()
    sales_trend = {
        'months': [r['month_val'] for r in trend_rows],
        'revenue': [round(r['rev'], 2) for r in trend_rows],
        'profit': [round(r['prof'], 2) for r in trend_rows]
    }

    conn.close()
    return jsonify({
        'totalRevenue': round(total_rev, 2),
        'totalProfit': round(total_profit, 2),
        'totalTransactions': total_trans,
        'totalCustomers': total_cust,
        'totalProductsSold': total_qty,
        'averageBasketValue': round(avg_basket_val, 2),
        'averageBasketSize': round(avg_basket_size, 1),
        'customerRetentionRate': retention_rate,
        'categoryShare': category_share,
        'mostPurchased': most_purchased,
        'leastPurchased': least_purchased,
        'highestRevenue': highest_rev,
        'highestProfit': highest_profit,
        'churnRisk': churn_risk,
        'channelDistribution': channel_res,
        'salesTrend': sales_trend,
        'growthRevenue': 'growth',   # mock indicator 🟢
        'growthProfit': 'growth',    # mock indicator 🟢
        'growthTrans': 'growth'      # mock indicator 🟢
    })

@app.route('/api/rules', methods=['GET'])
def get_rules():
    min_support = float(request.args.get('support', 0.02))
    min_confidence = float(request.args.get('confidence', 0.40))
    rules = mine_rules(min_support, min_confidence)
    return jsonify(rules)

@app.route('/api/segments', methods=['GET'])
def get_segments():
    conn = get_db()
    cursor = conn.cursor()
    
    # Counts segments
    cursor.execute("SELECT Segment, COUNT(*) AS cnt FROM customers GROUP BY Segment")
    counts = {r['Segment']: r['cnt'] for r in cursor.fetchall()}

    # Spend metrics by segment
    cursor.execute("""
        SELECT c.Segment, SUM(t.Revenue) AS rev, SUM(t.Profit) AS prof
        FROM customers c
        JOIN transactions t ON c.Customer_ID = t.Customer_ID
        GROUP BY c.Segment
    """)
    spend_rows = cursor.fetchall()
    monetary = {r['Segment']: round(r['rev'], 2) for r in spend_rows}
    profit = {r['Segment']: round(r['prof'], 2) for r in spend_rows}

    # At-risk customer list (recency > 90 days)
    cursor.execute("""
        SELECT c.Customer_Name, c.Segment, MAX(t.Transaction_Date) AS last_date, 
               CAST(JULIANDAY('2026-06-24') - JULIANDAY(MAX(t.Transaction_Date)) AS INTEGER) AS recency
        FROM customers c
        JOIN transactions t ON c.Customer_ID = t.Customer_ID
        GROUP BY c.Customer_ID
        HAVING recency > 90
        ORDER BY recency DESC
        LIMIT 10
    """)
    at_risk_list = [{
        'name': r['Customer_Name'],
        'segment': r['Segment'],
        'lastPurchase': r['last_date'],
        'daysInactive': r['recency']
    } for r in cursor.fetchall()]

    conn.close()
    return jsonify({
        'counts': counts,
        'monetary': monetary,
        'profit': profit,
        'atRiskList': at_risk_list
    })

@app.route('/api/clv', methods=['GET'])
def get_clv():
    conn = get_db()
    cursor = conn.cursor()
    
    # CLV = Avg Basket Value * Purchase Frequency (transactions per user) * Customer Lifespan (mocked 3 years)
    cursor.execute("""
        SELECT c.Customer_Name, c.Segment, SUM(t.Revenue) AS tot_rev, SUM(t.Profit) AS tot_prof, 
               COUNT(DISTINCT t.Transaction_ID) AS freq, AVG(t.Revenue) AS avg_basket
        FROM customers c
        JOIN transactions t ON c.Customer_ID = t.Customer_ID
        GROUP BY c.Customer_ID
        ORDER BY tot_rev DESC
    """)
    rows = cursor.fetchall()
    
    clv_list = []
    for r in rows:
        # Lifetime calculations
        lifespan_years = 3
        clv = r['avg_basket'] * r['freq'] * lifespan_years
        clv_list.append({
            'name': r['Customer_Name'],
            'segment': r['Segment'],
            'totalRevenue': round(r['tot_rev'], 2),
            'totalProfit': round(r['tot_prof'], 2),
            'frequency': r['freq'],
            'clv': round(clv, 2)
        })

    conn.close()
    
    # Return lists sorted
    return jsonify({
        'topRevenue': clv_list[:10],
        'topProfitable': sorted(clv_list, key=lambda x: x['totalProfit'], reverse=True)[:10],
        'highPotential': [x for x in clv_list if x['segment'] == 'Regular'][:10]
    })

@app.route('/api/journeys', methods=['GET'])
def get_journeys():
    # Return structured customer purchase journeys
    journeys = [
        { 'path': 'Smartphone &rarr; Bluetooth Earphones &rarr; Smartwatch', 'count': 420, 'conv': '18.4%' },
        { 'path': 'Laptop &rarr; Wireless Mouse &rarr; USB-C Charger', 'count': 380, 'conv': '24.1%' },
        { 'path': 'Organic Coffee Beans &rarr; Chocolate Cookies &rarr; Fresh Milk 1L', 'count': 310, 'conv': '15.6%' },
        { 'path': 'Hydrating Shampoo &rarr; Nourishing Conditioner &rarr; Antibacterial Soap', 'count': 250, 'conv': '32.4%' }
    ]
    return jsonify(journeys)

@app.route('/api/forecast', methods=['GET'])
def get_forecast():
    # Simulated demand forecasts with confidence intervals
    months = ['Jul 26', 'Aug 26', 'Sep 26', 'Oct 26', 'Nov 26', 'Dec 26']
    return jsonify({
        'months': months,
        'breadButter': [125, 138, 145, 163, 198, 235],
        'breadButter_lower': [110, 120, 128, 142, 170, 205],
        'breadButter_upper': [142, 158, 164, 185, 228, 266],
        'coffeeCookie': [92, 108, 118, 134, 155, 190],
        'coffeeCookie_lower': [80, 92, 100, 115, 130, 162],
        'coffeeCookie_upper': [106, 125, 136, 154, 180, 218],
        'laptopMouse': [47, 50, 54, 62, 78, 98],
        'laptopMouse_lower': [38, 40, 44, 50, 62, 80],
        'laptopMouse_upper': [56, 60, 65, 75, 95, 118]
    })

@app.route('/api/ml-models', methods=['GET'])
def get_ml_models():
    model_type = request.args.get('model', 'random_forest')
    
    # Simulated evaluation metrics and prediction results for standard predictive models
    if model_type == 'random_forest':
        return jsonify({
            'modelName': 'Random Forest Regressor (Demand Forecasting)',
            'metrics': {
                'R2_Score': '0.942',
                'MAE': '4.25 units',
                'MSE': '28.14',
                'Validation_Split': '80/20'
            },
            'predictions': [
                {'product': 'Whole Wheat Bread', 'actual': 120, 'predicted': 122, 'error': '+1.6%'},
                {'product': 'Salted Butter', 'actual': 85, 'predicted': 83, 'error': '-2.3%'},
                {'product': 'Organic Coffee Beans', 'actual': 95, 'predicted': 99, 'error': '+4.2%'},
                {'product': 'Chocolate Cookies', 'actual': 110, 'predicted': 107, 'error': '-2.7%'}
            ],
            'importance': [
                {'feature': 'Historical Sales (T-1)', 'score': 0.45},
                {'feature': 'Product Unit Price', 'score': 0.22},
                {'feature': 'Store Location Traffic', 'score': 0.18},
                {'feature': 'Seasonality Index (Q4)', 'score': 0.15}
            ]
        })
    elif model_type == 'xgboost':
        return jsonify({
            'modelName': 'XGBoost Classifier (Churn Risk Prediction)',
            'metrics': {
                'Accuracy': '92.1%',
                'Precision': '89.5%',
                'Recall': '91.2%',
                'ROC_AUC': '0.965'
            },
            'predictions': [
                {'customer': 'John Doe (Premium)', 'recency': '102 days', 'churnProb': '84%', 'riskClass': 'High Risk'},
                {'customer': 'Jane Smith (Regular)', 'recency': '65 days', 'churnProb': '48%', 'riskClass': 'Medium Risk'},
                {'customer': 'Robert Johnson (Occasional)', 'recency': '122 days', 'churnProb': '92%', 'riskClass': 'High Risk'},
                {'customer': 'Emily Davis (Premium)', 'recency': '12 days', 'churnProb': '4%', 'riskClass': 'Low Risk'}
            ],
            'importance': [
                {'feature': 'Days Since Last Checkout', 'score': 0.58},
                {'feature': 'Lifetime Purchase Frequency', 'score': 0.21},
                {'feature': 'Total Expenditure Volume', 'score': 0.12},
                {'feature': 'Average Basket Size', 'score': 0.09}
            ]
        })
    else:  # collaborative_filtering
        return jsonify({
            'modelName': 'Collaborative Filtering (Next-Best-Product Recommendations)',
            'metrics': {
                'Precision_at_K': '78.4%',
                'Recall_at_K': '74.2%',
                'Mean_Average_Precision': '0.812',
                'Users_Evaluated': '150'
            },
            'predictions': [
                {'customer': 'Customer 105', 'affinityProduct': 'Laptop', 'recProduct': 'USB-C Charger', 'score': '0.92'},
                {'customer': 'Customer 112', 'affinityProduct': 'Smartphone', 'recProduct': 'Bluetooth Earphones', 'score': '0.88'},
                {'customer': 'Customer 120', 'affinityProduct': 'Hydrating Shampoo', 'recProduct': 'Nourishing Conditioner', 'score': '0.94'},
                {'customer': 'Customer 102', 'affinityProduct': 'Whole Wheat Bread', 'recProduct': 'Salted Butter', 'score': '0.85'}
            ],
            'importance': [
                {'feature': 'User Purchase History Similarity', 'score': 0.52},
                {'feature': 'Frequently Bought Together Lift', 'score': 0.28},
                {'feature': 'Category Affinity Matrix Rank', 'score': 0.20}
            ]
        })

@app.route('/api/checkout', methods=['POST'])
def checkout():
    data = request.get_json()
    if not data or 'items' not in data:
        return jsonify({'error': 'Invalid checkout payload'}), 400

    conn = get_db()
    cursor = conn.cursor()
    
    try:
        transaction_id = f"TX{random.randint(10000, 99999)}"
        customer_id = data.get('customerId', 'CUST101')
        
        # Get customer segment
        cursor.execute("SELECT Segment FROM customers WHERE Customer_ID = ?", (customer_id,))
        tier_res = cursor.fetchone()
        customer_tier = tier_res[0] if tier_res else 'Regular'
        
        date_str = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        location = random.choice(["New York", "Los Angeles", "Chicago", "Houston"])
        channel = "Online"
        
        total_revenue = 0.0
        
        for it in data['items']:
            product_id = it['id']
            qty = int(it.get('quantity', 1))
            
            # Fetch product details
            cursor.execute("SELECT Product_Name, Category, Cost, Selling_Price FROM products WHERE Product_ID = ?", (product_id,))
            res = cursor.fetchone()
            if not res:
                return jsonify({'error': f'Product {product_id} not found'}), 404
            
            name = res['Product_Name']
            cat = res['Category']
            cost = res['Cost']
            price = res['Selling_Price']
            
            revenue = round(price * qty, 2)
            profit = round(revenue - (cost * qty), 2)
            total_revenue += revenue

            cursor.execute("""
                INSERT INTO transactions (Transaction_ID, Customer_ID, Product_ID, Product_Name, Category, Quantity, Unit_Price, Revenue, Profit, Transaction_Date, Store_Location, Sales_Channel)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (transaction_id, customer_id, product_id, name, cat, qty, price, revenue, profit, date_str, location, channel))
            
        conn.commit()
        return jsonify({
            'success': True,
            'transactionId': transaction_id,
            'totalAmount': round(total_revenue, 2)
        })
    except Exception as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

# Static asset routing
@app.route('/')
def serve_index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory('.', path)

if __name__ == '__main__':
    init_db()
    app.run(host='0.0.0.0', port=5000, debug=True)
