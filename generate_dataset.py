import os
import csv
import random
from datetime import datetime, timedelta

# 1. Define Products Catalog
PRODUCTS = [
    # Electronics
    { 'Product_ID': 'P01', 'Product_Name': 'Laptop', 'Category': 'Electronics', 'Sub_Category': 'Computers', 'Brand': 'Dell', 'Cost': 750.00, 'Selling_Price': 999.00 },
    { 'Product_ID': 'P02', 'Product_Name': 'Wireless Mouse', 'Category': 'Electronics', 'Sub_Category': 'Accessories', 'Brand': 'Logitech', 'Cost': 10.00, 'Selling_Price': 29.99 },
    { 'Product_ID': 'P03', 'Product_Name': 'USB-C Charger', 'Category': 'Electronics', 'Sub_Category': 'Accessories', 'Brand': 'Anker', 'Cost': 12.00, 'Selling_Price': 39.99 },
    { 'Product_ID': 'P04', 'Product_Name': 'Mechanical Keyboard', 'Category': 'Electronics', 'Sub_Category': 'Accessories', 'Brand': 'Keychron', 'Cost': 20.00, 'Selling_Price': 59.99 },
    { 'Product_ID': 'P05', 'Product_Name': 'HD Monitor', 'Category': 'Electronics', 'Sub_Category': 'Displays', 'Brand': 'Samsung', 'Cost': 130.00, 'Selling_Price': 199.99 },
    { 'Product_ID': 'P06', 'Product_Name': 'Bluetooth Earphones', 'Category': 'Electronics', 'Sub_Category': 'Audio', 'Brand': 'Sony', 'Cost': 15.00, 'Selling_Price': 49.99 },
    { 'Product_ID': 'P07', 'Product_Name': 'Smartwatch', 'Category': 'Electronics', 'Sub_Category': 'Wearables', 'Brand': 'Apple', 'Cost': 90.00, 'Selling_Price': 149.99 },
    { 'Product_ID': 'P08', 'Product_Name': 'Smartphone', 'Category': 'Electronics', 'Sub_Category': 'Mobiles', 'Brand': 'Samsung', 'Cost': 550.00, 'Selling_Price': 799.00 },
    # Grocery
    { 'Product_ID': 'P09', 'Product_Name': 'Organic Coffee Beans', 'Category': 'Grocery', 'Sub_Category': 'Beverages', 'Brand': 'Starbucks', 'Cost': 4.00, 'Selling_Price': 12.99 },
    { 'Product_ID': 'P10', 'Product_Name': 'Chocolate Cookies', 'Category': 'Grocery', 'Sub_Category': 'Bakery', 'Brand': 'Oreo', 'Cost': 1.20, 'Selling_Price': 3.99 },
    { 'Product_ID': 'P11', 'Product_Name': 'Fresh Milk 1L', 'Category': 'Grocery', 'Sub_Category': 'Dairy', 'Brand': 'Amul', 'Cost': 1.20, 'Selling_Price': 2.49 },
    { 'Product_ID': 'P12', 'Product_Name': 'Whole Wheat Bread', 'Category': 'Grocery', 'Sub_Category': 'Bakery', 'Brand': 'Modern', 'Cost': 1.10, 'Selling_Price': 2.99 },
    { 'Product_ID': 'P13', 'Product_Name': 'Salted Butter', 'Category': 'Grocery', 'Sub_Category': 'Dairy', 'Brand': 'Amul', 'Cost': 1.80, 'Selling_Price': 4.49 },
    { 'Product_ID': 'P14', 'Product_Name': 'Free-range Eggs 12pk', 'Category': 'Grocery', 'Sub_Category': 'Dairy', 'Brand': 'Eggoz', 'Cost': 1.90, 'Selling_Price': 3.99 },
    { 'Product_ID': 'P15', 'Product_Name': 'Cheddar Cheese Block', 'Category': 'Grocery', 'Sub_Category': 'Dairy', 'Brand': 'Britannia', 'Cost': 3.00, 'Selling_Price': 6.49 },
    # Personal Care
    { 'Product_ID': 'P16', 'Product_Name': 'Hydrating Shampoo', 'Category': 'Personal Care', 'Sub_Category': 'Haircare', 'Brand': 'Loreal', 'Cost': 2.50, 'Selling_Price': 8.99 },
    { 'Product_ID': 'P17', 'Product_Name': 'Nourishing Conditioner', 'Category': 'Personal Care', 'Sub_Category': 'Haircare', 'Brand': 'Loreal', 'Cost': 2.20, 'Selling_Price': 7.99 },
    { 'Product_ID': 'P18', 'Product_Name': 'Antibacterial Soap', 'Category': 'Personal Care', 'Sub_Category': 'Skincare', 'Brand': 'Dettol', 'Cost': 0.50, 'Selling_Price': 2.49 },
    # Apparel
    { 'Product_ID': 'P19', 'Product_Name': 'Cotton T-Shirt', 'Category': 'Apparel', 'Sub_Category': 'Menswear', 'Brand': 'Zara', 'Cost': 6.00, 'Selling_Price': 19.99 },
    { 'Product_ID': 'P20', 'Product_Name': 'Denim Jeans', 'Category': 'Apparel', 'Sub_Category': 'Menswear', 'Brand': 'Levi\'s', 'Cost': 18.00, 'Selling_Price': 49.99 },
    { 'Product_ID': 'P21', 'Product_Name': 'Athletic Socks 3pk', 'Category': 'Apparel', 'Sub_Category': 'Accessories', 'Brand': 'Nike', 'Cost': 1.80, 'Selling_Price': 8.99 },
    { 'Product_ID': 'P22', 'Product_Name': 'Running Sneakers', 'Category': 'Apparel', 'Sub_Category': 'Footwear', 'Brand': 'Nike', 'Cost': 28.00, 'Selling_Price': 69.99 }
]

# 2. Generate Customers (150 profiles)
def generate_customers():
    first_names = ["John", "Emily", "Michael", "Sarah", "David", "Jessica", "James", "Amanda", "Robert", "Ashley", "William", "Taylor", "Joseph", "Megan", "Daniel", "Lauren"]
    last_names = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas"]
    regions = ["East", "West", "North", "South"]
    genders = ["Male", "Female"]
    
    customers = []
    start_date = datetime.now() - timedelta(days=365)
    
    for i in range(1, 151):
        cust_id = f"CUST{100+i}"
        name = f"{random.choice(first_names)} {random.choice(last_names)}"
        gender = random.choice(genders)
        age = random.randint(18, 65)
        region = random.choice(regions)
        signup_days = random.randint(0, 300)
        signup_date = (start_date + timedelta(days=signup_days)).strftime('%Y-%m-%d')
        
        # Segment bias (rebuilt dynamically in code based on transactions)
        segment = 'Premium' if i <= 20 else 'Loyal' if i <= 50 else 'Regular' if i <= 100 else 'Occasional' if i <= 135 else 'At-Risk'
        
        customers.append({
            'Customer_ID': cust_id,
            'Customer_Name': name,
            'Gender': gender,
            'Age': age,
            'Region': region,
            'Signup_Date': signup_date,
            'Segment': segment
        })
    return customers

# 3. Generate Transaction Baskets (1200 transactions)
def generate_transactions(customers):
    patterns = [
        { 'items': ['Whole Wheat Bread', 'Salted Butter'], 'prob': 0.70 },
        { 'items': ['Organic Coffee Beans', 'Chocolate Cookies'], 'prob': 0.65 },
        { 'items': ['Laptop', 'Wireless Mouse'], 'prob': 0.60 },
        { 'items': ['Laptop', 'USB-C Charger'], 'prob': 0.75 },
        { 'items': ['Smartphone', 'Bluetooth Earphones'], 'prob': 0.55 },
        { 'items': ['Hydrating Shampoo', 'Nourishing Conditioner'], 'prob': 0.80 },
        { 'items': ['Cotton T-Shirt', 'Denim Jeans'], 'prob': 0.50 },
        { 'items': ['Running Sneakers', 'Athletic Socks 3pk'], 'prob': 0.65 }
    ]
    
    locations = ["New York", "Los Angeles", "Chicago", "Houston", "Phoenix", "Philadelphia"]
    channels = ["Online", "In-Store"]
    
    transactions = []
    total_transactions = 1200
    start_date = datetime.now() - timedelta(days=180)
    
    for t_id in range(1, total_transactions + 1):
        cust = random.choice(customers)
        cust_id = cust['Customer_ID']
        cust_segment = cust['Segment']
        
        basket_set = set()
        items_in_basket = []
        
        # Pattern injection
        for pattern in patterns:
            # bias based on segments
            prob_multiplier = 1.2 if cust_segment in ['Premium', 'Loyal'] else 0.8
            if random.random() < (pattern['prob'] * 0.35 * prob_multiplier):
                for item_name in pattern['items']:
                    if item_name not in basket_set:
                        basket_set.add(item_name)
                        p = next(x for x in PRODUCTS if x['Product_Name'] == item_name)
                        items_in_basket.append(p)
                        
        # Add random noise items
        noise_count = random.randint(1, 3)
        for _ in range(noise_count):
            p = random.choice(PRODUCTS)
            if p['Product_Name'] not in basket_set:
                basket_set.add(p['Product_Name'])
                items_in_basket.append(p)
                
        # Premium/High-margin bias
        if cust_segment == 'Premium' and random.random() < 0.4:
            p = random.choice([x for x in PRODUCTS if x['Selling_Price'] > 50])
            if p['Product_Name'] not in basket_set:
                basket_set.add(p['Product_Name'])
                items_in_basket.append(p)
                
        # Fill transactions rows
        trans_id = f"TX{10000 + t_id}"
        trans_date = (start_date + timedelta(days=t_id/6.8)).strftime('%Y-%m-%d %H:%M:%S')
        location = random.choice(locations)
        channel = random.choice(channels)
        
        for p in items_in_basket:
            quantity = random.randint(1, 2) if p['Selling_Price'] < 20 else 1
            revenue = round(quantity * p['Selling_Price'], 2)
            profit = round(revenue - (quantity * p['Cost']), 2)
            
            transactions.append({
                'Transaction_ID': trans_id,
                'Customer_ID': cust_id,
                'Product_ID': p['Product_ID'],
                'Product_Name': p['Product_Name'],
                'Category': p['Category'],
                'Quantity': quantity,
                'Unit_Price': p['Selling_Price'],
                'Revenue': revenue,
                'Profit': profit,
                'Transaction_Date': trans_date,
                'Store_Location': location,
                'Sales_Channel': channel
            })
            
    return transactions

# Main Pipeline
def run_pipeline():
    print("Generating synthetic retail dataset...")
    customers = generate_customers()
    transactions = generate_transactions(customers)
    
    # Save Products CSV
    with open('products.csv', 'w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=PRODUCTS[0].keys())
        writer.writeheader()
        writer.writerows(PRODUCTS)
        
    # Save Customers CSV
    with open('customers.csv', 'w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=customers[0].keys())
        writer.writeheader()
        writer.writerows(customers)
        
    # Save Transactions CSV
    with open('transactions.csv', 'w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=transactions[0].keys())
        writer.writeheader()
        writer.writerows(transactions)
        
    print("Dataset generated and exported successfully: transactions.csv, customers.csv, products.csv.")

if __name__ == '__main__':
    run_pipeline()
