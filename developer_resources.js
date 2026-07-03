/**
 * SmartBasket AI - Developer & Analyst Hub resources
 * This file contains raw code snippets for Python, SQL, and DAX used in the UI.
 */

const DeveloperResources = {
  datasetSchema: `
-- Table 1: transactions
CREATE TABLE transactions (
    transaction_id VARCHAR(50) PRIMARY KEY,
    customer_id VARCHAR(50),
    transaction_date TIMESTAMP,
    store_id VARCHAR(10),
    payment_method VARCHAR(20),
    total_amount DECIMAL(10, 2)
);

-- Table 2: transaction_items
CREATE TABLE transaction_items (
    transaction_item_id SERIAL PRIMARY KEY,
    transaction_id VARCHAR(50) REFERENCES transactions(transaction_id),
    product_id VARCHAR(50) REFERENCES products(product_id),
    quantity INTEGER,
    unit_price DECIMAL(10, 2),
    subtotal DECIMAL(10, 2)
);

-- Table 3: products
CREATE TABLE products (
    product_id VARCHAR(50) PRIMARY KEY,
    product_name VARCHAR(100),
    category VARCHAR(50),
    cost_price DECIMAL(10, 2),
    retail_price DECIMAL(10, 2),
    stock_quantity INTEGER
);

-- Table 4: customers
CREATE TABLE customers (
    customer_id VARCHAR(50) PRIMARY KEY,
    first_name VARCHAR(50),
    last_name VARCHAR(50),
    email VARCHAR(100),
    gender VARCHAR(10),
    join_date DATE,
    membership_tier VARCHAR(20) -- 'Premium', 'Regular', 'Occasional', 'At-Risk'
);
`,

  pythonApriori: `import pandas as pd
import numpy as np
from mlxtend.frequent_patterns import apriori
from mlxtend.frequent_patterns import association_rules

def run_apriori_analysis(transactions_df, min_support=0.02, min_confidence=0.3):
    """
    Executes Market Basket Analysis using the Apriori Algorithm.
    
    Parameters:
    - transactions_df: Pandas DataFrame containing columns 'transaction_id' and 'product_name'
    - min_support: Minimum support threshold
    - min_confidence: Minimum confidence threshold
    """
    print("Preparing transaction basket (one-hot encoding)...")
    
    # 1. Group by transaction and construct a list of products
    basket = (transactions_df
              .groupby(['transaction_id', 'product_name'])['quantity']
              .sum().unstack().reset_index().fillna(0)
              .set_index('transaction_id'))
    
    # 2. Convert quantities to binary values (1 if purchased, 0 otherwise)
    def encode_units(x):
        if x <= 0:
            return False
        return True
    
    basket_sets = basket.map(encode_units)
    
    print(f"Basket matrix shape: {basket_sets.shape}")
    print("Running Apriori Algorithm...")
    
    # 3. Find frequent itemsets
    frequent_itemsets = apriori(basket_sets, min_support=min_support, use_colnames=True)
    
    print(f"Found {len(frequent_itemsets)} frequent itemsets with min_support={min_support}")
    if len(frequent_itemsets) == 0:
        return None, None
        
    # 4. Generate association rules
    rules = association_rules(frequent_itemsets, metric="confidence", min_threshold=min_confidence)
    
    # 5. Calculate Conviction metric manually (if not present)
    # Conviction = (1 - support(consequent)) / (1 - confidence)
    if 'conviction' not in rules.columns:
        rules['support_consequent'] = rules['consequent_support']
        rules['conviction'] = (1 - rules['support_consequent']) / (1 - rules['confidence'] + 1e-7)
        # Handle infinite conviction
        rules['conviction'] = rules['conviction'].replace([np.inf, -np.inf], 99.0)
    
    # Sort by Lift desc
    rules = rules.sort_values(by='lift', ascending=False)
    
    return frequent_itemsets, rules

# Sample Execution code
if __name__ == "__main__":
    # Create sample transaction data
    data = {
        'transaction_id': [1, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5, 5, 5, 6, 6, 7, 7, 7],
        'product_name': ['Laptop', 'Mouse', 'Charger', 'Shampoo', 'Conditioner', 
                         'Coffee', 'Milk', 'Biscuits', 'Laptop', 'Mouse', 
                         'Coffee', 'Biscuits', 'Bread', 'Shampoo', 'Conditioner',
                         'Laptop', 'Charger', 'Mouse'],
        'quantity': [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1]
    }
    df = pd.DataFrame(data)
    
    frequent, rules_df = run_apriori_analysis(df, min_support=0.1, min_confidence=0.5)
    
    if rules_df is not None:
        print("\\n--- Generated Association Rules (Top 5) ---")
        for idx, row in rules_df.head(5).iterrows():
            antecedents = list(row['antecedents'])
            consequents = list(row['consequents'])
            print(f"Rule: {antecedents} -> {consequents}")
            print(f"  Support: {row['support']:.3f} | Confidence: {row['confidence']:.3f} | Lift: {row['lift']:.3f} | Conviction: {row['conviction']:.3f}\\n")
`,

  pythonFPGrowth: `import pandas as pd
import numpy as np
from mlxtend.frequent_patterns import fpgrowth
from mlxtend.frequent_patterns import association_rules

def run_fpgrowth_analysis(transactions_df, min_support=0.02, min_confidence=0.3):
    """
    Executes Market Basket Analysis using the FP-Growth (Frequent Pattern Growth) Algorithm.
    FPGrowth is significantly faster and more memory-efficient than Apriori for large datasets.
    """
    print("Preparing transaction basket (one-hot encoding)...")
    
    # 1. Group by transaction and pivot
    basket = (transactions_df
              .groupby(['transaction_id', 'product_name'])['quantity']
              .sum().unstack().reset_index().fillna(0)
              .set_index('transaction_id'))
    
    # 2. Encode to boolean values
    basket_sets = basket.map(lambda x: True if x > 0 else False)
    
    print("Running FP-Growth Algorithm...")
    
    # 3. Find frequent itemsets using FPGrowth
    frequent_itemsets = fpgrowth(basket_sets, min_support=min_support, use_colnames=True)
    
    print(f"Found {len(frequent_itemsets)} frequent itemsets using FP-Growth")
    if len(frequent_itemsets) == 0:
        return None, None
        
    # 4. Generate association rules
    rules = association_rules(frequent_itemsets, metric="confidence", min_threshold=min_confidence)
    
    # Calculate Conviction
    if 'conviction' not in rules.columns:
        rules['conviction'] = (1 - rules['consequent_support']) / (1 - rules['confidence'] + 1e-7)
        rules['conviction'] = rules['conviction'].replace([np.inf, -np.inf], 99.0)
        
    # Sort rules
    rules = rules.sort_values(by='lift', ascending=False)
    
    return frequent_itemsets, rules

if __name__ == "__main__":
    # Create sample transaction data
    data = {
        'transaction_id': [1, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5, 5, 5, 6, 6, 7, 7, 7],
        'product_name': ['Laptop', 'Mouse', 'Charger', 'Shampoo', 'Conditioner', 
                         'Coffee', 'Milk', 'Biscuits', 'Laptop', 'Mouse', 
                         'Coffee', 'Biscuits', 'Bread', 'Shampoo', 'Conditioner',
                         'Laptop', 'Charger', 'Mouse'],
        'quantity': [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1]
    }
    df = pd.DataFrame(data)
    
    frequent, rules_df = run_fpgrowth_analysis(df, min_support=0.1, min_confidence=0.5)
    print("FP-Growth Completed successfully. Dataframes generated.")
`,

  sqlQueries: `
-- 1. Executive Summary KPIs: Total Revenue, Transactions, Customers, Avg Basket Size, Avg Basket Value
SELECT 
    COUNT(DISTINCT transaction_id) AS total_transactions,
    COUNT(DISTINCT customer_id) AS total_customers,
    SUM(total_amount) AS total_revenue,
    AVG(total_amount) AS avg_basket_value,
    (SELECT AVG(item_count) FROM (
        SELECT transaction_id, SUM(quantity) AS item_count 
        FROM transaction_items 
        GROUP BY transaction_id
    ) AS items_per_trans) AS avg_basket_size
FROM transactions;

-- 2. Top 10 Most Purchased Products
SELECT 
    p.product_name,
    p.category,
    SUM(ti.quantity) AS total_qty_sold,
    SUM(ti.subtotal) AS total_sales_revenue,
    COUNT(DISTINCT ti.transaction_id) AS appearance_in_transactions
FROM transaction_items ti
JOIN products p ON ti.product_id = p.product_id
GROUP BY p.product_id, p.product_name, p.category
ORDER BY total_qty_sold DESC
LIMIT 10;

-- 3. Least Purchased Products (Underperforming Items needing attention)
SELECT 
    p.product_name,
    p.category,
    COALESCE(SUM(ti.quantity), 0) AS total_qty_sold,
    p.stock_quantity AS current_stock
FROM products p
LEFT JOIN transaction_items ti ON p.product_id = ti.product_id
GROUP BY p.product_id, p.product_name, p.category, p.stock_quantity
ORDER BY total_qty_sold ASC
LIMIT 10;

-- 4. Co-Purchase Pair Frequency (Product Association Prep)
-- Finds product pairs frequently bought together in the same transaction
SELECT 
    p1.product_name AS product_a,
    p2.product_name AS product_b,
    COUNT(DISTINCT ti1.transaction_id) AS co_purchase_count
FROM transaction_items ti1
JOIN transaction_items ti2 ON ti1.transaction_id = ti2.transaction_id AND ti1.product_id < ti2.product_id
JOIN products p1 ON ti1.product_id = p1.product_id
JOIN products p2 ON ti2.product_id = p2.product_id
GROUP BY p1.product_name, p2.product_name
ORDER BY co_purchase_count DESC
LIMIT 15;

-- 5. Customer Segmentation RFM & Purchase Behavior Analysis
WITH CustomerStats AS (
    SELECT 
        t.customer_id,
        COUNT(DISTINCT t.transaction_id) AS frequency,
        SUM(t.total_amount) AS monetary,
        AVG(t.total_amount) AS avg_monetary,
        MAX(t.transaction_date) AS last_purchase_date,
        AVG(item_totals.basket_size) AS avg_basket_size
    FROM transactions t
    JOIN (
        SELECT transaction_id, SUM(quantity) AS basket_size
        FROM transaction_items
        GROUP BY transaction_id
    ) item_totals ON t.transaction_id = item_totals.transaction_id
    GROUP BY t.customer_id
),
RecencyCalc AS (
    SELECT 
        *,
        DATE_PART('day', '2026-06-20'::TIMESTAMP - last_purchase_date) AS recency
    FROM CustomerStats
)
SELECT 
    customer_id,
    frequency,
    monetary,
    recency,
    avg_basket_size,
    CASE 
        WHEN recency <= 30 AND frequency >= 10 AND monetary >= 1000 THEN 'Premium Customer'
        WHEN recency <= 60 AND frequency >= 4 THEN 'Regular Customer'
        WHEN recency > 90 AND frequency < 3 THEN 'At-Risk Customer'
        ELSE 'Occasional Customer'
    END AS customer_segment
FROM RecencyCalc;
`,

  daxMeasures: `
-- =========================================================================
-- POWER BI / DAX MEASURES FOR MARKET BASKET ANALYSIS
-- =========================================================================

-- 1. Total Transactions
Total Transactions = DISTINCTCOUNT(Transactions[transaction_id])

-- 2. Total Customers
Total Customers = DISTINCTCOUNT(Transactions[customer_id])

-- 3. Total Sales Revenue
Total Revenue = SUM(Transactions[total_amount])

-- 4. Average Basket Value
Average Basket Value = [Total Revenue] / [Total Transactions]

-- 5. Average Basket Size (Items per Transaction)
Average Basket Size = DIVIDE(SUM(TransactionItems[quantity]), [Total Transactions], 0)

-- 6. Basket Health Score (Profitability & Diversity Measure)
Basket Health Score = 
AVERAGEX(
    Transactions,
    VAR DistinctCategories = CALCULATE(DISTINCTCOUNT(Products[category]))
    VAR TotalQty = CALCULATE(SUM(TransactionItems[quantity]))
    VAR ProfitMargin = DIVIDE(
        CALCULATE(SUM(TransactionItems[subtotal])) - CALCULATE(SUMX(TransactionItems, TransactionItems[quantity] * RELATED(Products[cost_price]))),
        CALCULATE(SUM(TransactionItems[subtotal])), 
        0
    )
    RETURN (DistinctCategories * 20) + (ProfitMargin * 100)
)

-- 7. Rule Support (DAX for Product A & B bought together)
-- To use, create two tables for products: 'Product' and 'FilterProduct' (disconnected)
Co-Purchase Count = 
CALCULATE(
    [Total Transactions],
    CALCULATETABLE(
        SUMMARIZE(TransactionItems, TransactionItems[transaction_id]),
        USERELATIONSHIP(TransactionItems[product_id], Products[product_id])
    ),
    CALCULATETABLE(
        SUMMARIZE(TransactionItems, TransactionItems[transaction_id]),
        USERELATIONSHIP(TransactionItems[product_id], FilterProduct[product_id])
    )
)

Rule Support = DIVIDE([Co-Purchase Count], CALCULATE([Total Transactions], ALL(Transactions)), 0)

-- 8. Rule Confidence (Product A -> Product B)
Rule Confidence = 
VAR TransactionsA = CALCULATE([Total Transactions], USERELATIONSHIP(TransactionItems[product_id], Products[product_id]))
RETURN DIVIDE([Co-Purchase Count], TransactionsA, 0)

-- 9. Rule Lift
Rule Lift = 
VAR TransactionsA = CALCULATE([Total Transactions], USERELATIONSHIP(TransactionItems[product_id], Products[product_id]))
VAR TransactionsB = CALCULATE([Total Transactions], ALL(Transactions), USERELATIONSHIP(TransactionItems[product_id], FilterProduct[product_id]))
VAR TotalTrans = CALCULATE([Total Transactions], ALL(Transactions))
VAR SupportB = DIVIDE(TransactionsB, TotalTrans, 0)
RETURN DIVIDE([Rule Confidence], SupportB, 0)
`
};

// Expose to window for client use
window.DeveloperResources = DeveloperResources;
