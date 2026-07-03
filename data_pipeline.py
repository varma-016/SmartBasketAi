import os
import sqlite3
import pandas as pd
import numpy as np

def run_cleaning_pipeline():
    print("--------------------------------------------------")
    print("      SmartBasket AI - Data Cleaning Pipeline     ")
    print("--------------------------------------------------")

    # 1. Load CSV files
    print("[1/4] Loading raw retail datasets...")
    if not (os.path.exists('products.csv') and os.path.exists('customers.csv') and os.path.exists('transactions.csv')):
        print("❌ Error: CSV dataset files not found. Run generate_dataset.py first.")
        return

    df_products = pd.read_csv('products.csv')
    df_customers = pd.read_csv('customers.csv')
    df_transactions = pd.read_csv('transactions.csv')

    print(f"  - Loaded Products: {df_products.shape[0]} records, {df_products.shape[1]} columns")
    print(f"  - Loaded Customers: {df_customers.shape[0]} records, {df_customers.shape[1]} columns")
    print(f"  - Loaded Transactions: {df_transactions.shape[0]} records, {df_transactions.shape[1]} columns")

    # 2. Data Cleaning & Normalization
    print("\n[2/4] Executing cleaning & integrity checks...")
    
    # Check for missing values
    null_cols = df_transactions.isnull().sum()
    if null_cols.sum() > 0:
        print(f"  - Warning: Found missing values in columns: {null_cols[null_cols > 0]}")
        # Clean null values (forward-fill or drop depending on category)
        df_transactions.dropna(subset=['Transaction_ID', 'Product_ID'], inplace=True)
    else:
        print("  - Integrity Check: No missing critical values found.")

    # Remove duplicates
    dup_transactions = df_transactions.duplicated(subset=['Transaction_ID', 'Product_ID']).sum()
    if dup_transactions > 0:
        print(f"  - Warning: Found {dup_transactions} duplicate transaction rows. Dropping duplicates.")
        df_transactions.drop_duplicates(subset=['Transaction_ID', 'Product_ID'], inplace=True)
    else:
        print("  - Integrity Check: No duplicate records found.")

    # Clean text columns
    for df in [df_products, df_customers, df_transactions]:
        for col in df.select_dtypes(include=['object']).columns:
            df[col] = df[col].astype(str).str.strip()

    # Clean numeric columns
    df_products['Cost'] = pd.to_numeric(df_products['Cost'], errors='coerce')
    df_products['Selling_Price'] = pd.to_numeric(df_products['Selling_Price'], errors='coerce')
    df_transactions['Quantity'] = pd.to_numeric(df_transactions['Quantity'], errors='coerce').fillna(1).astype(int)
    df_transactions['Unit_Price'] = pd.to_numeric(df_transactions['Unit_Price'], errors='coerce')
    
    # 3. Data Validation & Audit checks
    print("\n[3/4] Running audit calculations...")
    
    # Validate calculations
    calculated_rev = df_transactions['Quantity'] * df_transactions['Unit_Price']
    diff_rev = np.abs(df_transactions['Revenue'] - calculated_rev)
    if (diff_rev > 0.01).sum() > 0:
        print("  - Discrepancy found in Revenue calculations. Repairing Revenue values...")
        df_transactions['Revenue'] = calculated_rev
    
    # Validate Profit calculations
    # Join with cost to verify profit margin
    df_merged = df_transactions.merge(df_products[['Product_ID', 'Cost']], on='Product_ID', how='left')
    calculated_profit = df_merged['Revenue'] - (df_merged['Quantity'] * df_merged['Cost'])
    diff_profit = np.abs(df_transactions['Profit'] - calculated_profit)
    if (diff_profit > 0.01).sum() > 0:
         print("  - Discrepancy found in Profit calculations. Repairing Profit values...")
         df_transactions['Profit'] = calculated_profit.round(2)
         
    print("  - Calculations audit: Revenue and Profit aligned correctly.")

    # 4. Save to Clean Database
    print("\n[4/4] Seeding verified data to SQLite retail.db...")
    conn = sqlite3.connect('retail.db')
    cursor = conn.cursor()

    # Drop existing tables if they exist to start fresh
    cursor.execute("DROP TABLE IF EXISTS transactions")
    cursor.execute("DROP TABLE IF EXISTS customers")
    cursor.execute("DROP TABLE IF EXISTS products")
    conn.commit()

    # Write tables from cleaned DataFrames
    df_products.to_sql('products', conn, if_exists='replace', index=False)
    df_customers.to_sql('customers', conn, if_exists='replace', index=False)
    df_transactions.to_sql('transactions', conn, if_exists='replace', index=False)

    # Re-apply Schema Primary Keys & Indices for speed optimization
    # (Since pandas to_sql doesn't preserve constraints)
    print("  - Optimizing index structures and relational query maps...")
    
    # Create Indexes
    cursor.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_prod_id ON products(Product_ID)")
    cursor.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_cust_id ON customers(Customer_ID)")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_trans_id ON transactions(Transaction_ID)")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_trans_cust ON transactions(Customer_ID)")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_trans_prod ON transactions(Product_ID)")
    
    conn.commit()
    conn.close()
    print("--------------------------------------------------")
    print("  Success! Data pipeline executed cleanly. retail.db created.")
    print("--------------------------------------------------")

if __name__ == '__main__':
    run_cleaning_pipeline()
