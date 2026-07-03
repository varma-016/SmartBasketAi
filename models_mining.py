import os
import sqlite3
import pandas as pd
import numpy as np

def mine_association_rules(min_support=0.02, min_confidence=0.40):
    print("--------------------------------------------------")
    print("     SmartBasket AI - Association Rule Mining     ")
    print("--------------------------------------------------")
    
    # 1. Fetch transactions from SQLite
    print("[1/3] Fetching transactions from SQLite...")
    if not os.path.exists('retail.db'):
        print("❌ Error: retail.db not found. Please run data_pipeline.py first.")
        return
        
    conn = sqlite3.connect('retail.db')
    cursor = conn.cursor()
    cursor.execute("SELECT Transaction_ID, Product_Name FROM transactions")
    rows = cursor.fetchall()
    conn.close()

    # Organize transactions into baskets
    baskets = {}
    for tid, pname in rows:
        baskets.setdefault(tid, []).append(pname)
        
    transactions = [set(items) for items in baskets.values()]
    N = len(transactions)
    print(f"  - Loaded {N} distinct transaction baskets.")

    if N == 0:
        print("❌ Error: No transactions found in database.")
        return

    # 2. Mine Frequent Itemsets (Apriori Algorithm logic)
    print("\n[2/3] Mining frequent itemsets & rules...")
    
    # Count 1-itemsets
    item_counts = {}
    for t in transactions:
        for item in t:
            item_counts[item] = item_counts.get(item, 0) + 1
            
    freq_1 = {item: count / N for item, count in item_counts.items() if count / N >= min_support}
    print(f"  - Mined {len(freq_1)} frequent 1-itemsets (Support >= {min_support*100}%).")

    # Count 2-itemsets (pairs)
    pair_counts = {}
    for t in transactions:
        freq_items = [item for item in t if item in freq_1]
        freq_items.sort()
        for i in range(len(freq_items)):
            for j in range(i + 1, len(freq_items)):
                pair = (freq_items[i], freq_items[j])
                pair_counts[pair] = pair_counts.get(pair, 0) + 1

    freq_2 = {pair: count / N for pair, count in pair_counts.items() if count / N >= min_support}
    print(f"  - Mined {len(freq_2)} frequent 2-itemsets (Support >= {min_support*100}%).")

    # 3. Generate Association Rules
    print("\n[3/3] Generating association rules & affinity metrics...")
    rules = []
    
    for (itemA, itemB), support in freq_2.items():
        supportA = freq_1[itemA]
        supportB = freq_1[itemB]
        
        # Rule A -> B
        confAB = support / supportA
        if confAB >= min_confidence:
            liftAB = confAB / supportB
            convAB = (1 - supportB) / (1 - confAB + 1e-7)
            # Affinity Score: weighted combination
            affinityAB = min(100, int((support * 100 * 0.2) + (confAB * 100 * 0.4) + (min(liftAB / 5.0, 1.0) * 100 * 0.4)))
            affinity_class = "Very Strong" if affinityAB >= 90 else "Strong" if affinityAB >= 75 else "Moderate" if affinityAB >= 50 else "Weak"
            
            rules.append({
                'antecedent': itemA,
                'consequent': itemB,
                'support': round(support, 4),
                'confidence': round(confAB, 4),
                'lift': round(liftAB, 3),
                'conviction': round(convAB, 2),
                'affinity_score': affinityAB,
                'affinity_class': affinity_class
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
                'conviction': round(convBA, 2),
                'affinity_score': affinityBA,
                'affinity_class': affinity_class
            })

    # Sort and save rules
    df_rules = pd.DataFrame(rules)
    if not df_rules.empty:
        df_rules.sort_values(by='lift', ascending=False, inplace=True)
        df_rules.to_csv('mined_rules.csv', index=False)
        print(f"  - Mined {len(rules)} association rules successfully.")
        print(f"  - Top 5 associations exported:")
        print(df_rules[['antecedent', 'consequent', 'confidence', 'lift', 'affinity_class']].head(5).to_string(index=False))
        print("\n  - Mined rules saved to: mined_rules.csv")
    else:
        print("  - No association rules mined that satisfy the thresholds.")

    print("--------------------------------------------------")

if __name__ == '__main__':
    mine_association_rules()
