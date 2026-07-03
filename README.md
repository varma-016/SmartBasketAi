# SmartBasket AI: Market Basket Analysis & Customer Purchase Intelligence System

SmartBasket AI is an enterprise-grade retail business intelligence and machine learning analytics platform. It discovers customer buying patterns, mines product association rules, generates cross-selling opportunities, projects Customer Lifetime Value (CLV), classifies customer churn risk, predicts future demand, and recommends store shelf placements.

---

## 📁 Repository Structure

```
SmartBasketAI/
│
├── generate_dataset.py      # Synthetic retail data generator pipeline
├── data_pipeline.py         # Data cleaning, validation, and SQLite seeding pipeline
├── models_mining.py         # Standalone Python association rule miner (Apriori)
├── server.py                # Flask REST API backend server (port 5000)
├── app_streamlit.py         # Streamlit visual data application (port 8501)
│
├── index.html               # Upgraded 7-page dashboard interface
├── style.css                # Premium responsive glassmorphic CSS styling
├── app.js                   # Interactive logic, Cytoscape network mapping, and simulation engine
├── developer_resources.js   # Copyable code snippet resources for dev hub
│
├── queries.sql              # Clean SQL queries for business intelligence
├── dax_measures.txt         # Power BI/DAX measures for dashboard reports
├── requirements.txt         # Python package dependencies
├── products.csv             # Synthetic products catalog CSV dataset
├── customers.csv            # Synthetic customers profiles CSV dataset
└── transactions.csv         # Synthetic transaction baskets CSV dataset
```

---

## 🚀 Execution Instructions

First, ensure you have Python installed, then install dependencies:
```bash
pip install -r requirements.txt
```

### 1. Run Data Cleaning & Seeding Pipeline
Regenerate and seed the SQLite database from CSV datasets:
```bash
python data_pipeline.py
```

### 2. Launch the Flask Backend API & Web Server
Starts the Flask server hosting the main web interface and endpoints:
```bash
python server.py
```
Open [http://localhost:5000](http://localhost:5000) in your browser to view the **7-page glassmorphic dashboard**.

### 3. Launch the Streamlit Data Application
Starts the Streamlit interactive dashboard with filters, Plotly charts, and NetworkX graphs:
```bash
python -m streamlit run app_streamlit.py --server.port 8501
```
Open [http://localhost:8501](http://localhost:8501) in your browser.

---

## 📊 7-Page Dashboard Details

* **Page 1 – Executive Summary**: Core KPI indicators (Revenue, Profit, Transactions, Customers, Avg Basket Size/Value, Retention) with 🟢 Growth / 🔴 Decline indicator trends.
* **Page 2 – Transaction Analytics**: Category revenue shares, volume product rankings (Top 5 / Bottom 5), highest revenue items, highest profit items, and channel distribution.
* **Page 3 – Market Basket Analysis**: Dynamic Apriori sliders (support, confidence), interactive Cytoscape network graph showing product connections, co-purchase heatmap grid, and association rules table.
* **Page 4 – Customer Intelligence**: Behavioral segments (Premium, Loyal, Regular, Occasional, At-Risk), churn risk distributions, and CLV tables.
* **Page 5 – Recommendation Engine**: Virtual Basket Health Calculator with dynamic cross-sells and a personalized "Next Best Product" recommender.
* **Page 6 – Demand Forecasting**: 6-Month forecasting line chart for top bundles and conversion journey sequences.
* **Page 7 – AI Insights**: Strategy checklists, shelf optimizer layout recommendation aisles, and a Revenue Impact Simulator.

---

## 🧬 Algorithm Mathematics

### Association Rule Mining
* **Support**: Popularity of an itemset.
  $$\text{Support}(A \rightarrow B) = \frac{\text{Transactions containing both } A \text{ and } B}{\text{Total Transactions } (N)}$$
* **Confidence**: Reliability of the rule.
  $$\text{Confidence}(A \rightarrow B) = \frac{\text{Support}(A \cup B)}{\text{Support}(A)}$$
* **Lift**: Strength of the rule relative to random chance.
  $$\text{Lift}(A \rightarrow B) = \frac{\text{Confidence}(A \rightarrow B)}{\text{Support}(B)}$$
* **Conviction**: Level of directional dependence.
  $$\text{Conviction}(A \rightarrow B) = \frac{1 - \text{Support}(B)}{1 - \text{Confidence}(A \rightarrow B)}$$

### Product Affinity Score (0–100)
A weighted, scaled combination of Support, Confidence, and Lift:
$$\text{Affinity Score} = 0.20 \times (\text{Support} \times 100) + 0.40 \times (\text{Confidence} \times 100) + 0.40 \times \left(\min\left(\frac{\text{Lift}}{5.0}, 1.0\right) \times 100\right)$$

### Customer Lifetime Value (CLV)
$$\text{CLV} = \text{Average Basket Value} \times \text{Annual Visit Frequency} \times \text{Projected Lifespan (3 years)}$$
