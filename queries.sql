-- =========================================================================
-- SmartBasket AI - SQL Analytics Queries
-- =========================================================================

-- 1. Top 5 Best Selling Products by Quantity and Revenue
SELECT 
    Product_Name, 
    Category, 
    SUM(Quantity) AS Total_Quantity_Sold, 
    ROUND(SUM(Revenue), 2) AS Total_Revenue,
    ROUND(SUM(Profit), 2) AS Total_Profit
FROM transactions
GROUP BY Product_ID
ORDER BY Total_Quantity_Sold DESC
LIMIT 5;

-- 2. Top 5 Most Profitable Products
SELECT 
    Product_Name, 
    Category, 
    ROUND(SUM(Profit), 2) AS Total_Profit
FROM transactions
GROUP BY Product_ID
ORDER BY Total_Profit DESC
LIMIT 5;

-- 3. Product Co-Purchase Frequency (Market Basket Associations)
-- Finds pairs of products purchased in the same transaction
SELECT 
    t1.Product_Name AS Product_A, 
    t2.Product_Name AS Product_B, 
    COUNT(*) AS Co_Purchase_Count
FROM transactions t1
JOIN transactions t2 
    ON t1.Transaction_ID = t2.Transaction_ID 
    AND t1.Product_ID < t2.Product_ID -- Avoid duplicate pairs (A-B and B-A) and self-joins
GROUP BY Product_A, Product_B
ORDER BY Co_Purchase_Count DESC
LIMIT 10;

-- 4. Customer Segmentation by RFM Score (Recency, Frequency, Monetary)
-- Classifies customer profiles into Premium, Loyal, Regular, Occasional, and At-Risk
WITH Customer_RFM AS (
    SELECT 
        Customer_ID,
        -- Recency: Days since last transaction (relative to simulated date 2026-06-24)
        CAST(JULIANDAY('2026-06-24') - JULIANDAY(MAX(Transaction_Date)) AS INTEGER) AS Recency,
        -- Frequency: Count of distinct transaction baskets
        COUNT(DISTINCT Transaction_ID) AS Frequency,
        -- Monetary: Total spend
        SUM(Revenue) AS Monetary
    FROM transactions
    GROUP BY Customer_ID
)
SELECT 
    c.Customer_Name,
    r.Recency AS Days_Since_Last_Purchase,
    r.Frequency AS Total_Purchases,
    ROUND(r.Monetary, 2) AS Total_Spend,
    CASE 
        WHEN r.Monetary >= 1000 AND r.Frequency >= 10 THEN 'Premium'
        WHEN r.Frequency >= 6 AND r.Recency < 45 THEN 'Loyal'
        WHEN r.Frequency >= 3 AND r.Recency < 60 THEN 'Regular'
        WHEN r.Recency > 90 THEN 'At-Risk'
        ELSE 'Occasional'
    END AS RFM_Segment
FROM customers c
JOIN Customer_RFM r ON c.Customer_ID = r.Customer_ID
ORDER BY Total_Spend DESC;

-- 5. Customer Churn Risk Classification
-- Categorizes customer churn likelihood based on transaction recency
WITH Last_Transaction AS (
    SELECT 
        Customer_ID,
        CAST(JULIANDAY('2026-06-24') - JULIANDAY(MAX(Transaction_Date)) AS INTEGER) AS Days_Inactive
    FROM transactions
    GROUP BY Customer_ID
)
SELECT 
    c.Customer_Name,
    COALESCE(lt.Days_Inactive, 999) AS Days_Inactive,
    CASE 
        WHEN lt.Days_Inactive > 90 OR lt.Days_Inactive IS NULL THEN 'High Churn Risk'
        WHEN lt.Days_Inactive BETWEEN 60 AND 90 THEN 'Medium Churn Risk'
        ELSE 'Low Churn Risk (Active)'
    END AS Churn_Risk_Level
FROM customers c
LEFT JOIN Last_Transaction lt ON c.Customer_ID = lt.Customer_ID
ORDER BY Days_Inactive DESC;

-- 6. Customer Lifetime Value (CLV) Calculation
-- CLV = Average Basket Value * Annual Visit Frequency * Lifespan (mocked at 3 years)
SELECT 
    c.Customer_Name,
    c.Segment,
    COUNT(DISTINCT t.Transaction_ID) AS Visits,
    ROUND(AVG(t.Revenue), 2) AS Avg_Basket_Value,
    -- Lifespan calculated for 3 years
    ROUND(AVG(t.Revenue) * COUNT(DISTINCT t.Transaction_ID) * 3, 2) AS Projected_CLV
FROM customers c
JOIN transactions t ON c.Customer_ID = t.Customer_ID
GROUP BY c.Customer_ID
ORDER BY Projected_CLV DESC
LIMIT 10;
