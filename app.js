/**
 * SmartBasket AI - Logic Engine & Data Generator
 */

// Define products dataset with metadata
const ProductsData = [
  { id: 'P01', name: 'Laptop', price: 999.00, cost: 750.00, margin: 0.25, category: 'Electronics' },
  { id: 'P02', name: 'Wireless Mouse', price: 29.99, cost: 10.00, margin: 0.67, category: 'Electronics' },
  { id: 'P03', name: 'USB-C Charger', price: 39.99, cost: 12.00, margin: 0.70, category: 'Electronics' },
  { id: 'P04', name: 'Mechanical Keyboard', price: 59.99, cost: 20.00, margin: 0.67, category: 'Electronics' },
  { id: 'P05', name: 'HD Monitor', price: 199.99, cost: 130.00, margin: 0.35, category: 'Electronics' },
  { id: 'P06', name: 'Bluetooth Earphones', price: 49.99, cost: 15.00, margin: 0.70, category: 'Electronics' },
  { id: 'P07', name: 'Smartwatch', price: 149.99, cost: 90.00, margin: 0.40, category: 'Electronics' },
  { id: 'P08', name: 'Smartphone', price: 799.00, cost: 550.00, margin: 0.31, category: 'Electronics' },
  { id: 'P09', name: 'Organic Coffee Beans', price: 12.99, cost: 4.00, margin: 0.69, category: 'Grocery' },
  { id: 'P10', name: 'Chocolate Cookies', price: 3.99, cost: 1.20, margin: 0.70, category: 'Grocery' },
  { id: 'P11', name: 'Fresh Milk 1L', price: 2.49, cost: 1.20, margin: 0.52, category: 'Grocery' },
  { id: 'P12', name: 'Whole Wheat Bread', price: 2.99, cost: 1.10, margin: 0.63, category: 'Grocery' },
  { id: 'P13', name: 'Salted Butter', price: 4.49, cost: 1.80, margin: 0.60, category: 'Grocery' },
  { id: 'P14', name: 'Free-range Eggs 12pk', price: 3.99, cost: 1.90, margin: 0.52, category: 'Grocery' },
  { id: 'P15', name: 'Cheddar Cheese Block', price: 6.49, cost: 3.00, margin: 0.54, category: 'Grocery' },
  { id: 'P16', name: 'Hydrating Shampoo', price: 8.99, cost: 2.50, margin: 0.72, category: 'Personal Care' },
  { id: 'P17', name: 'Nourishing Conditioner', price: 7.99, cost: 2.20, margin: 0.72, category: 'Personal Care' },
  { id: 'P18', name: 'Antibacterial Soap', price: 2.49, cost: 0.50, margin: 0.80, category: 'Personal Care' },
  { id: 'P19', name: 'Cotton T-Shirt', price: 19.99, cost: 6.00, margin: 0.70, category: 'Apparel' },
  { id: 'P20', name: 'Denim Jeans', price: 49.99, cost: 18.00, margin: 0.64, category: 'Apparel' },
  { id: 'P21', name: 'Athletic Socks 3pk', price: 8.99, cost: 1.80, margin: 0.80, category: 'Apparel' },
  { id: 'P22', name: 'Running Sneakers', price: 69.99, cost: 28.00, margin: 0.60, category: 'Apparel' }
];

// Global state variables
let Transactions = [];
let Customers = [];
let Freq1Itemsets = {};
let AssociationRules = [];
let SelectedBasket = [];
let charts = {};

// Progressive Backend Connectivity
let backendActive = false;
const BACKEND_URL = "http://localhost:5000";

async function checkBackendStatus() {
  try {
    const res = await fetch(`${BACKEND_URL}/api/kpis`);
    if (res.ok) {
      backendActive = true;
      return true;
    }
  } catch (e) {
    console.log("Python backend is offline. Running in offline/Firebase fallback mode.");
  }
  backendActive = false;
  return false;
}

// Helper to generate transaction dataset with embedded rules
function generateDataset() {
  const transactionsList = [];
  const customerList = [];
  
  // Create 120 customers with different behavioral patterns
  const customerTiers = ['Premium', 'Regular', 'Occasional', 'At-Risk'];
  for (let i = 1; i <= 150; i++) {
    const tier = i <= 20 ? 'Premium' : i <= 80 ? 'Regular' : i <= 120 ? 'Occasional' : 'At-Risk';
    customerList.push({
      id: `CUST${100 + i}`,
      name: `Customer ${100 + i}`,
      tier: tier,
      spend: 0,
      visits: 0,
      recency: tier === 'Premium' ? Math.floor(Math.random() * 15) : 
               tier === 'Regular' ? Math.floor(Math.random() * 45) + 5 : 
               tier === 'Occasional' ? Math.floor(Math.random() * 60) + 30 : 
                                       Math.floor(Math.random() * 120) + 90,
      basketSizeSum: 0
    });
  }

  // Define structured purchase patterns (co-purchase probabilities)
  const patternRules = [
    { items: ['Whole Wheat Bread', 'Salted Butter'], prob: 0.75, tierBias: ['Regular', 'Premium'] },
    { items: ['Organic Coffee Beans', 'Chocolate Cookies'], prob: 0.70, tierBias: ['Premium', 'Regular', 'Occasional'] },
    { items: ['Laptop', 'Wireless Mouse'], prob: 0.65, tierBias: ['Premium', 'Regular'] },
    { items: ['Laptop', 'USB-C Charger'], prob: 0.80, tierBias: ['Premium'] },
    { items: ['Smartphone', 'Bluetooth Earphones'], prob: 0.60, tierBias: ['Regular', 'Premium'] },
    { items: ['Hydrating Shampoo', 'Nourishing Conditioner'], prob: 0.85, tierBias: ['Regular', 'Premium', 'Occasional'] },
    { items: ['Cotton T-Shirt', 'Denim Jeans'], prob: 0.55, tierBias: ['Regular', 'Occasional'] },
    { items: ['Running Sneakers', 'Athletic Socks 3pk'], prob: 0.70, tierBias: ['Premium', 'Regular'] },
    { items: ['Fresh Milk 1L', 'Free-range Eggs 12pk', 'Whole Wheat Bread'], prob: 0.50, tierBias: ['Regular', 'Premium'] }
  ];

  const categories = ['Electronics', 'Grocery', 'Personal Care', 'Apparel'];

  // Generate 1200 transactions
  const totalTransactions = 1200;
  for (let tId = 1; tId <= totalTransactions; tId++) {
    // Pick random customer
    const custIndex = Math.floor(Math.random() * customerList.length);
    const customer = customerList[custIndex];
    
    const itemsInBasket = [];
    const basketSet = new Set();
    
    // Choose what pattern (if any) to inject based on probabilities
    patternRules.forEach(rule => {
      if (rule.tierBias.includes(customer.tier)) {
        if (Math.random() < (rule.prob * 0.45)) { // scaled probability
          rule.items.forEach(item => {
            if (!basketSet.has(item)) {
              basketSet.add(item);
              const p = ProductsData.find(p => p.name === item);
              itemsInBasket.push({ ...p, quantity: 1 });
            }
          });
        }
      }
    });

    // Add some random noise items
    const extraCount = Math.floor(Math.random() * 3) + 1;
    for (let j = 0; j < extraCount; j++) {
      const randomProd = ProductsData[Math.floor(Math.random() * ProductsData.length)];
      if (!basketSet.has(randomProd.name)) {
        basketSet.add(randomProd.name);
        itemsInBasket.push({ ...randomProd, quantity: 1 });
      }
    }

    // Adjust size for tier
    if (customer.tier === 'Premium' && Math.random() < 0.5) {
      // Add one more electronic or high value
      const highVal = ProductsData.filter(p => p.price > 40);
      const randomHigh = highVal[Math.floor(Math.random() * highVal.length)];
      if (!basketSet.has(randomHigh.name)) {
        basketSet.add(randomHigh.name);
        itemsInBasket.push({ ...randomHigh, quantity: 1 });
      }
    }

    // Calculate totals
    let transTotal = 0;
    itemsInBasket.forEach(item => {
      transTotal += item.price * item.quantity;
    });

    // Update customer stats
    customer.spend += transTotal;
    customer.visits += 1;
    customer.basketSizeSum += itemsInBasket.length;

    transactionsList.push({
      transactionId: `TX${10000 + tId}`,
      customerId: customer.id,
      customerTier: customer.tier,
      date: new Date(2026, 0, 1 + Math.floor(tId / 3.5)), // Jan to Dec spreading
      items: itemsInBasket,
      totalAmount: parseFloat(transTotal.toFixed(2))
    });
  }

  // Tidy up customer averages
  customerList.forEach(c => {
    c.spend = parseFloat(c.spend.toFixed(2));
    c.avgBasketSize = c.visits > 0 ? parseFloat((c.basketSizeSum / c.visits).toFixed(1)) : 0;
  });

  Transactions = transactionsList;
  Customers = customerList;
}

// Apriori Rule Mining Implementation (JavaScript / Python Backend)
async function mineRules(minSupport, minConfidence) {
  if (backendActive) {
    try {
      const res = await fetch(`${BACKEND_URL}/api/rules?support=${minSupport}&confidence=${minConfidence}`);
      AssociationRules = await res.json();
      
      // Seed support values for Cytoscape sizing
      Freq1Itemsets = {};
      AssociationRules.forEach(rule => {
        Freq1Itemsets[rule.antecedent] = rule.support;
        Freq1Itemsets[rule.consequent] = rule.support;
      });
      return;
    } catch(e) {
      console.error("Backend rules fetch failed. Running offline miner.", e);
    }
  }

  const N = Transactions.length;
  
  // 1. Calculate Support for 1-itemsets
  const itemCounts = {};
  Transactions.forEach(t => {
    t.items.forEach(item => {
      itemCounts[item.name] = (itemCounts[item.name] || 0) + 1;
    });
  });

  Freq1Itemsets = {};
  for (let item in itemCounts) {
    const support = itemCounts[item] / N;
    if (support >= minSupport) {
      Freq1Itemsets[item] = support;
    }
  }

  // 2. Calculate Support for 2-itemsets (Pairs)
  const pairCounts = {};
  Transactions.forEach(t => {
    const items = t.items.map(item => item.name);
    // Find all unique pairs
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const itemA = items[i];
        const itemB = items[j];
        if (Freq1Itemsets[itemA] && Freq1Itemsets[itemB]) {
          const pairKey = itemA < itemB ? `${itemA} | ${itemB}` : `${itemB} | ${itemA}`;
          pairCounts[pairKey] = (pairCounts[pairKey] || 0) + 1;
        }
      }
    }
  });

  const freq2Itemsets = [];
  for (let pairKey in pairCounts) {
    const support = pairCounts[pairKey] / N;
    if (support >= minSupport) {
      const [itemA, itemB] = pairKey.split(' | ');
      freq2Itemsets.push({ itemA, itemB, support });
    }
  }

  // 3. Generate Association Rules
  AssociationRules = [];
  freq2Itemsets.forEach(pair => {
    const { itemA, itemB, support } = pair;
    
    // Check Rule: A -> B
    const supportA = Freq1Itemsets[itemA];
    const supportB = Freq1Itemsets[itemB];
    
    const confidenceAB = support / supportA;
    if (confidenceAB >= minConfidence) {
      const liftAB = confidenceAB / supportB;
      const convictionAB = (1 - supportB) / (1 - confidenceAB + 1e-7);
      AssociationRules.push({
        antecedent: itemA,
        consequent: itemB,
        support: parseFloat(support.toFixed(4)),
        confidence: parseFloat(confidenceAB.toFixed(4)),
        lift: parseFloat(liftAB.toFixed(3)),
        conviction: convictionAB > 50 ? 99.0 : parseFloat(convictionAB.toFixed(2))
      });
    }

    // Check Rule: B -> A
    const confidenceBA = support / supportB;
    if (confidenceBA >= minConfidence) {
      const liftBA = confidenceBA / supportA;
      const convictionBA = (1 - supportA) / (1 - confidenceBA + 1e-7);
      AssociationRules.push({
        antecedent: itemB,
        consequent: itemA,
        support: parseFloat(support.toFixed(4)),
        confidence: parseFloat(confidenceBA.toFixed(4)),
        lift: parseFloat(liftBA.toFixed(3)),
        conviction: convictionBA > 50 ? 99.0 : parseFloat(convictionBA.toFixed(2))
      });
    }
  });

  // Sort rules by Lift descending
  AssociationRules.sort((a, b) => b.lift - a.lift);
}

// Compute executive KPI stats
function getKpiMetrics() {
  const totalRev = Transactions.reduce((acc, t) => acc + t.totalAmount, 0);
  const avgBasketVal = totalRev / Transactions.length;
  
  let totalItemsCount = 0;
  Transactions.forEach(t => {
    totalItemsCount += t.items.reduce((acc, it) => acc + it.quantity, 0);
  });
  const avgBasketSize = totalItemsCount / Transactions.length;
  
  // Extract top-selling products
  const productSales = {};
  Transactions.forEach(t => {
    t.items.forEach(it => {
      productSales[it.name] = (productSales[it.name] || 0) + it.quantity;
    });
  });

  const sortedProducts = Object.keys(productSales).map(key => ({
    name: key,
    qty: productSales[key],
    category: ProductsData.find(p => p.name === key).category,
    price: ProductsData.find(p => p.name === key).price
  })).sort((a, b) => b.qty - a.qty);

  return {
    totalRevenue: totalRev,
    totalTransactions: Transactions.length,
    totalCustomers: Customers.length,
    averageBasketValue: avgBasketVal,
    averageBasketSize: avgBasketSize,
    mostPurchased: sortedProducts.slice(0, 5),
    leastPurchased: sortedProducts.slice(-5).reverse()
  };
}

// Basket Health Score Engine
function calculateBasketHealth(items) {
  if (items.length === 0) return { score: 0, margin: 0, diversity: 0, rulesCount: 0, status: 'Needs Items', recommendations: [] };

  const totalCost = items.reduce((acc, it) => acc + (it.cost * it.quantity), 0);
  const totalRetail = items.reduce((acc, it) => acc + (it.price * it.quantity), 0);
  const profitMargin = totalRetail > 0 ? (totalRetail - totalCost) / totalRetail : 0;
  
  // 1. Profitability (Profit Margin vs target 65%)
  const profitabilityScore = Math.min(profitMargin / 0.65, 1.0) * 25;
  
  // 2. Category Diversity (Unique categories vs 4 total categories)
  const categories = new Set(items.map(it => it.category));
  const diversityScore = (categories.size / 4) * 25;
  
  // 3. Average Basket Value (Total retail vs store average of $40.00)
  const basketValueScore = Math.min(totalRetail / 40.0, 1.0) * 25;
  
  // 4. Bundle Effectiveness (Rules matched in basket)
  let rulesTriggered = 0;
  const itemNames = items.map(it => it.name);
  AssociationRules.forEach(rule => {
    if (itemNames.includes(rule.antecedent) && itemNames.includes(rule.consequent)) {
      rulesTriggered++;
    }
  });
  const bundleScore = Math.min(rulesTriggered / 2, 1.0) * 25;
  
  // Calculate final health score (weighted)
  const score = Math.round(profitabilityScore + diversityScore + basketValueScore + bundleScore);
  
  // Health Status text
  let status = 'Needs Improvement';
  if (score >= 90) status = 'Excellent';
  else if (score >= 75) status = 'Good';
  else if (score >= 50) status = 'Average';

  // Recommendations: products that are strongly associated with items currently in the basket
  const recommendations = [];
  items.forEach(it => {
    AssociationRules.forEach(rule => {
      if (rule.antecedent === it.name && !itemNames.includes(rule.consequent)) {
        const recProd = ProductsData.find(p => p.name === rule.consequent);
        if (recProd && !recommendations.some(r => r.id === recProd.id)) {
          recommendations.push({
            ...recProd,
            confidence: rule.confidence,
            lift: rule.lift,
            reason: `Highly bought together with "${it.name}" (Confidence: ${(rule.confidence * 100).toFixed(0)}%)`
          });
        }
      }
    });
  });

  recommendations.sort((a, b) => b.confidence - a.confidence);

  return {
    score: score,
    margin: parseFloat((profitMargin * 100).toFixed(1)),
    diversity: categories.size,
    rulesCount: rulesTriggered,
    status: status,
    recommendations: recommendations.slice(0, 3)
  };
}

// Revenue Simulator Calculation
function simulateRevenueUplift(successRate, ticketUplift, transGrowth) {
  const kpis = getKpiMetrics();
  const baseRevenue = kpis.totalRevenue;
  
  // Simulating:
  // successRate is the probability of a recommendation being accepted (e.g. 5%)
  // ticketUplift is the average extra basket value percent when accepted (e.g. 15%)
  // transGrowth is the increase in repeat purchases due to personalization (e.g. 2%)
  
  const conversionMultiplier = (successRate / 100);
  const extraSpendFactor = (ticketUplift / 100);
  const transactionsMultiplier = (transGrowth / 100);
  
  // Basket value uplift on target transactions
  const recommendationBasketUplift = baseRevenue * conversionMultiplier * extraSpendFactor;
  
  // Loyalty repeat transactions revenue
  const repeatPurchasesRevenue = baseRevenue * transactionsMultiplier;
  
  const totalUplift = recommendationBasketUplift + repeatPurchasesRevenue;
  const newRevenue = baseRevenue + totalUplift;

  return {
    baseRevenue: baseRevenue,
    newRevenue: newRevenue,
    upliftAmount: totalUplift,
    upliftPercent: parseFloat(((totalUplift / baseRevenue) * 100).toFixed(2))
  };
}

// Generate Dynamic Product Bundles
function generateBundles(targetMargin, minLift) {
  const bundles = [];
  const processedPairs = new Set();

  AssociationRules.forEach(rule => {
    if (rule.lift >= minLift) {
      const pA = ProductsData.find(p => p.name === rule.antecedent);
      const pB = ProductsData.find(p => p.name === rule.consequent);
      
      if (!pA || !pB) return;
      
      const pairKey = pA.id < pB.id ? `${pA.id}-${pB.id}` : `${pB.id}-${pA.id}`;
      if (processedPairs.has(pairKey)) return;
      processedPairs.add(pairKey);

      // Compute bundle margins
      const originalPrice = pA.price + pB.price;
      const totalCost = pA.cost + pB.cost;
      
      // We offer a dynamic discount to hit the targetMargin or slightly above
      // Margin = (Price - Cost) / Price
      // Price = Cost / (1 - Margin)
      const targetPrice = totalCost / (1 - targetMargin);
      
      let discountPercent = 0;
      let bundlePrice = originalPrice;
      
      if (targetPrice < originalPrice) {
        // We can afford a discount!
        bundlePrice = Math.max(targetPrice, totalCost * 1.15); // cap discount at 15% above cost price
        discountPercent = ((originalPrice - bundlePrice) / originalPrice) * 100;
      }
      
      const bundleMargin = (bundlePrice - totalCost) / bundlePrice;

      bundles.push({
        productA: pA,
        productB: pB,
        originalPrice: originalPrice,
        bundlePrice: bundlePrice,
        discountPercent: parseFloat(discountPercent.toFixed(1)),
        margin: parseFloat((bundleMargin * 100).toFixed(1)),
        lift: rule.lift,
        confidence: rule.confidence,
        support: rule.support
      });
    }
  });

  return bundles.sort((a, b) => b.lift - a.lift).slice(0, 10);
}

// Store layout recommendations
function getStoreLayoutOptimizer() {
  const recommendations = [];
  
  // Categorize rule insights for layouts
  AssociationRules.forEach(rule => {
    if (rule.lift > 2.2 && rule.confidence > 0.45) {
      const pA = ProductsData.find(p => p.name === rule.antecedent);
      const pB = ProductsData.find(p => p.name === rule.consequent);
      
      if (!pA || !pB) return;
      
      // Determine strategy:
      // High-margin item placed next to low-margin everyday items (e.g. Bread -> Butter, Coffee -> Cookies)
      // If categories match: "Adjacent Placement in same section"
      // If categories mismatch: "Cross-Category Endcap Display"
      
      let strategy = "";
      let benefit = "";
      
      if (pA.category === pB.category) {
        strategy = `Co-locate "${pA.name}" and "${pB.name}" adjacent on the same shelf shelf-level.`;
        benefit = `Reduces customer friction, capturing immediate co-purchase conversions (Lift: ${rule.lift}x).`;
      } else {
        strategy = `Place cross-category Endcap Display for "${pA.name}" near "${pB.category}" section.`;
        benefit = `Drives impulse cross-purchases from secondary department visits.`;
      }

      recommendations.push({
        itemA: pA,
        itemB: pB,
        confidence: rule.confidence,
        lift: rule.lift,
        strategy: strategy,
        benefit: benefit
      });
    }
  });

  return recommendations.sort((a, b) => b.lift - a.lift).slice(0, 6);
}

// Render Cytoscape Graph
function drawProductNetwork() {
  const nodes = [];
  const edges = [];
  const uniqueItems = new Set();
  const N = Transactions.length;

  // Gather top nodes based on items having rules
  AssociationRules.slice(0, 20).forEach(rule => {
    uniqueItems.add(rule.antecedent);
    uniqueItems.add(rule.consequent);
  });

  // Convert to nodes with categories and sizes representing support
  uniqueItems.forEach(itemName => {
    const prod = ProductsData.find(p => p.name === itemName);
    const support = Freq1Itemsets[itemName] || 0.05;
    nodes.push({
      data: {
        id: itemName,
        label: itemName,
        category: prod ? prod.category : 'Grocery',
        size: 30 + (support * 200),
        color: prod ? (
          prod.category === 'Electronics' ? '#06b6d4' : // Neon Blue
          prod.category === 'Grocery' ? '#10b981' :      // Neon Green
          prod.category === 'Personal Care' ? '#a855f7' : // Purple
          '#f59e0b'                                       // Amber
        ) : '#6b7280'
      }
    });
  });

  // Make edges representing Lift
  const addedEdges = new Set();
  AssociationRules.slice(0, 20).forEach(rule => {
    const key = rule.antecedent < rule.consequent ? 
      `${rule.antecedent}-${rule.consequent}` : 
      `${rule.consequent}-${rule.antecedent}`;
      
    if (!addedEdges.has(key)) {
      addedEdges.add(key);
      edges.push({
        data: {
          id: key,
          source: rule.antecedent,
          target: rule.consequent,
          weight: Math.min(rule.lift * 2, 10),
          lift: rule.lift,
          label: `${rule.lift.toFixed(1)}x Lift`
        }
      });
    }
  });

  const cy = cytoscape({
    container: document.getElementById('cy-network'),
    elements: [...nodes, ...edges],
    style: [
      {
        selector: 'node',
        style: {
          'background-color': 'data(color)',
          'label': 'data(label)',
          'width': 'data(size)',
          'height': 'data(size)',
          'color': '#f8fafc',
          'font-family': 'Outfit, sans-serif',
          'font-size': '12px',
          'text-valign': 'center',
          'text-halign': 'bottom',
          'text-margin-y': '6px',
          'border-width': '2px',
          'border-color': '#1e293b'
        }
      },
      {
        selector: 'edge',
        style: {
          'width': 'data(weight)',
          'line-color': '#475569',
          'target-arrow-color': '#475569',
          'target-arrow-shape': 'triangle',
          'curve-style': 'bezier',
          'label': 'data(label)',
          'font-size': '10px',
          'color': '#94a3b8',
          'text-background-opacity': 0.8,
          'text-background-color': '#0f172a',
          'text-background-padding': '3px',
          'text-background-shape': 'round'
        }
      }
    ],
    layout: {
      name: 'cose',
      animate: false,
      fit: true,
      idealEdgeLength: 80,
      nodeOverlap: 10,
      componentSpacing: 80,
      nodeRepulsion: 2000,
      edgeElasticity: 100,
      nestingFactor: 5,
      gravity: 40,
      numIter: 150,
      initialTemp: 200,
      coolingFactor: 0.95,
      minTemp: 1.0
    }
  });

  // Enable click details
  cy.on('tap', 'node', function(evt){
    const node = evt.target;
    displayNodeDetails(node.id());
  });
}

function displayNodeDetails(nodeId) {
  const prod = ProductsData.find(p => p.name === nodeId);
  const support = Freq1Itemsets[nodeId] || 0;
  
  // Find rules associated with this product
  const rules = AssociationRules.filter(r => r.antecedent === nodeId);
  
  let rulesHtml = rules.slice(0, 3).map(r => `
    <div class="rule-mini-card">
      <strong>Buy this, buy ${r.consequent}</strong>
      <div>Confidence: ${(r.confidence*100).toFixed(0)}% | Lift: ${r.lift}x</div>
    </div>
  `).join('');
  
  if (rulesHtml === "") {
    rulesHtml = "<p class='text-gray-400'>No strong rules originating from this item.</p>";
  }

  const detailsContainer = document.getElementById('cy-details');
  detailsContainer.innerHTML = `
    <div class="glass-card" style="margin-top: 15px; border-left: 4px solid ${
      prod.category === 'Electronics' ? '#06b6d4' : 
      prod.category === 'Grocery' ? '#10b981' : 
      prod.category === 'Personal Care' ? '#a855f7' : '#f59e0b'
    }">
      <h4 style="margin: 0 0 10px 0;">${nodeId}</h4>
      <div style="font-size: 13px; margin-bottom: 8px;">
        <strong>Category:</strong> ${prod ? prod.category : 'N/A'}<br>
        <strong>Price:</strong> $${prod ? prod.price.toFixed(2) : '0.00'}<br>
        <strong>Global Support:</strong> ${(support * 100).toFixed(2)}%
      </div>
      <h5 style="margin: 10px 0 5px 0; font-size:12px;">Top Associated Purchase Rules:</h5>
      ${rulesHtml}
    </div>
  `;
}

// Initialise dashboard components and charts
// Initialise dashboard components and charts
async function initDashboard() {
  const backendReady = await checkBackendStatus();
  const dbBadge = document.getElementById('db-status-badge');
  
  if (backendReady) {
    dbBadge.innerHTML = '<i class="fa-solid fa-server"></i> Python Backend';
    dbBadge.className = 'badge';
    dbBadge.style.background = 'rgba(6, 182, 212, 0.15)';
    dbBadge.style.color = 'var(--neon-cyan)';
    console.log("Connected to Python Flask SQLite database server.");
  } else {
    const firebaseReady = await initFirebase();
    let dataLoadedFromCloud = false;

    if (firebaseReady) {
      dataLoadedFromCloud = await loadDataFromFirebase();
    }

    if (!dataLoadedFromCloud) {
      generateDataset();
    }
  }
  
  await mineRules(0.02, 0.40); // default Min Support 2%, Min Confidence 40%
  
  await renderKpiCards();
  renderRuleMinerTable();
  renderAIInsightsPanel();
  await renderCustomerSegmentation();
  await renderDemandForecasting();
  
  // Delay slightly to ensure tabs are visible and dimensions are set
  setTimeout(() => {
    drawProductNetwork();
  }, 300);
}

// Update table of association rules
function renderRuleMinerTable() {
  const tableBody = document.getElementById('rules-table-body');
  tableBody.innerHTML = '';

  AssociationRules.forEach(rule => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><span class="badge badge-ant">${rule.antecedent}</span></td>
      <td><span class="badge badge-con">${rule.consequent}</span></td>
      <td>${(rule.support * 100).toFixed(2)}%</td>
      <td>${(rule.confidence * 100).toFixed(1)}%</td>
      <td><span class="lift-badge ${rule.lift > 3 ? 'lift-strong' : rule.lift > 1.8 ? 'lift-medium' : 'lift-weak'}">${rule.lift.toFixed(2)}x</span></td>
      <td>${rule.conviction.toFixed(2)}</td>
    `;
    tableBody.appendChild(row);
  });

  // Render heatmap
  renderHeatmap();
}

// Render heat map showing pair-wise co-occurrences
function renderHeatmap() {
  const ctx = document.getElementById('heatmapChart').getContext('2d');
  
  // Extract top 6 items in association rules
  const topItems = Array.from(new Set(
    AssociationRules.slice(0, 10).map(r => r.antecedent)
  )).slice(0, 6);

  if (topItems.length === 0) return;

  const datasetPoints = [];
  const matrix = [];

  // Build matrix data
  for (let i = 0; i < topItems.length; i++) {
    matrix[i] = [];
    for (let j = 0; j < topItems.length; j++) {
      if (i === j) {
        matrix[i][j] = 100; // self co-purchase is 100%
      } else {
        // Find confidence of A -> B
        const rule = AssociationRules.find(r => r.antecedent === topItems[i] && r.consequent === topItems[j]);
        matrix[i][j] = rule ? Math.round(rule.confidence * 100) : 0;
      }
    }
  }

  // Draw visual matrix grid since ChartJS doesn't natively do heatmaps easily without extensions
  // We can render it as a horizontal bar chart or structured display in HTML for exact styling
  const container = document.getElementById('heatmap-container');
  container.innerHTML = '';
  
  const grid = document.createElement('div');
  grid.style.display = 'grid';
  grid.style.gridTemplateColumns = `120px repeat(${topItems.length}, 1fr)`;
  grid.style.gap = '4px';
  grid.style.marginTop = '15px';
  
  // Top Headers
  grid.appendChild(document.createElement('div')); // empty corner
  topItems.forEach(item => {
    const th = document.createElement('div');
    th.style.fontSize = '10px';
    th.style.fontWeight = 'bold';
    th.style.textAlign = 'center';
    th.style.padding = '5px';
    th.style.textOverflow = 'ellipsis';
    th.style.overflow = 'hidden';
    th.style.whiteSpace = 'nowrap';
    th.innerText = item;
    th.title = item;
    grid.appendChild(th);
  });

  // Rows
  for (let i = 0; i < topItems.length; i++) {
    const rowHeader = document.createElement('div');
    rowHeader.style.fontSize = '11px';
    rowHeader.style.fontWeight = 'bold';
    rowHeader.style.alignSelf = 'center';
    rowHeader.style.padding = '5px';
    rowHeader.innerText = topItems[i];
    grid.appendChild(rowHeader);

    for (let j = 0; j < topItems.length; j++) {
      const cell = document.createElement('div');
      cell.style.textAlign = 'center';
      cell.style.padding = '12px 5px';
      cell.style.fontSize = '11px';
      cell.style.fontWeight = 'bold';
      cell.style.borderRadius = '4px';
      
      const val = matrix[i][j];
      cell.innerText = `${val}%`;
      
      // Compute color scaling (purple/cyan mix)
      if (i === j) {
        cell.style.backgroundColor = 'rgba(71, 85, 105, 0.4)';
        cell.style.color = '#94a3b8';
      } else {
        const opacity = val / 100;
        cell.style.backgroundColor = `rgba(168, 85, 247, ${opacity})`;
        cell.style.color = opacity > 0.5 ? '#ffffff' : '#f8fafc';
      }
      
      grid.appendChild(cell);
    }
  }

  container.appendChild(grid);
}

// Render Executive KPI metrics
async function renderKpiCards() {
  let kpis = null;
  let onlineRev = 0;
  let instoreRev = 0;
  let categoryShare = {};
  let salesTrend = null;
  
  if (backendActive) {
    try {
      const res = await fetch(`${BACKEND_URL}/api/kpis`);
      const data = await res.json();
      
      document.getElementById('kpi-revenue').innerText = `$${data.totalRevenue.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 0})}`;
      document.getElementById('kpi-profit').innerText = `$${data.totalProfit.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 0})}`;
      document.getElementById('kpi-transactions').innerText = data.totalTransactions.toLocaleString();
      document.getElementById('kpi-customers').innerText = data.totalCustomers.toLocaleString();
      document.getElementById('kpi-basket-value').innerText = `$${data.averageBasketValue.toFixed(2)}`;
      document.getElementById('kpi-basket-size').innerText = data.averageBasketSize.toFixed(1);
      document.getElementById('kpi-retention').innerText = `${data.customerRetentionRate.toFixed(1)}%`;

      // Update Churn count badges
      document.getElementById('kpi-churn-high').innerText = data.churnRisk.high;
      document.getElementById('kpi-churn-med').innerText = data.churnRisk.medium;
      document.getElementById('kpi-churn-low').innerText = data.churnRisk.low;

      // Category Share
      categoryShare = data.categoryShare;

      // Rankings
      kpis = {
        mostPurchased: data.mostPurchased,
        leastPurchased: data.leastPurchased,
        highestRevenue: data.highestRevenue,
        highestProfit: data.highestProfit
      };

      // Sales Channel
      onlineRev = data.channelDistribution.Online || 0;
      instoreRev = data.channelDistribution['In-Store'] || 0;
      
      // Sales Trend
      salesTrend = data.salesTrend;

    } catch(e) {
      console.error("Backend KPI fetch failed. Using local fallback.", e);
      backendActive = false; // Trigger fallback
    }
  }

  if (!backendActive) {
    // Local offline calculations
    const totalRev = Transactions.reduce((acc, t) => acc + t.totalAmount, 0);
    
    // Calculate total cost and profit
    let totalCost = 0;
    Transactions.forEach(t => {
      t.items.forEach(it => {
        totalCost += (it.cost * it.quantity);
      });
    });
    const totalProfit = totalRev - totalCost;
    
    const avgBasketVal = Transactions.length > 0 ? totalRev / Transactions.length : 0;
    
    let totalItemsCount = 0;
    Transactions.forEach(t => {
      totalItemsCount += t.items.reduce((acc, it) => acc + it.quantity, 0);
    });
    const avgBasketSize = Transactions.length > 0 ? totalItemsCount / Transactions.length : 0;
    
    // Retention rate calculation
    const custVisits = {};
    Transactions.forEach(t => {
      custVisits[t.customerId] = (custVisits[t.customerId] || 0) + 1;
    });
    let retained = 0;
    for (let cId in custVisits) {
      if (custVisits[cId] >= 2) retained++;
    }
    const retentionRate = Customers.length > 0 ? (retained / Customers.length) * 100 : 0;

    // Churn Risk
    let churnHigh = 0, churnMed = 0, churnLow = 0;
    Customers.forEach(c => {
      if (c.recency > 90) churnHigh++;
      else if (c.recency >= 60) churnMed++;
      else churnLow++;
    });
    document.getElementById('kpi-churn-high').innerText = churnHigh;
    document.getElementById('kpi-churn-med').innerText = churnMed;
    document.getElementById('kpi-churn-low').innerText = churnLow;

    document.getElementById('kpi-revenue').innerText = `$${totalRev.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 0})}`;
    document.getElementById('kpi-profit').innerText = `$${totalProfit.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 0})}`;
    document.getElementById('kpi-transactions').innerText = Transactions.length.toLocaleString();
    document.getElementById('kpi-customers').innerText = Customers.length.toLocaleString();
    document.getElementById('kpi-basket-value').innerText = `$${avgBasketVal.toFixed(2)}`;
    document.getElementById('kpi-basket-size').innerText = avgBasketSize.toFixed(1);
    document.getElementById('kpi-retention').innerText = `${retentionRate.toFixed(1)}%`;

    // Category Breakdown
    categoryShare = {};
    Transactions.forEach(t => {
      t.items.forEach(it => {
        categoryShare[it.category] = (categoryShare[it.category] || 0) + (it.price * it.quantity);
      });
    });

    // Product calculations
    const productSales = {};
    const productRev = {};
    const productProf = {};
    
    Transactions.forEach(t => {
      t.items.forEach(it => {
        productSales[it.name] = (productSales[it.name] || 0) + it.quantity;
        productRev[it.name] = (productRev[it.name] || 0) + (it.price * it.quantity);
        productProf[it.name] = (productProf[it.name] || 0) + ((it.price - it.cost) * it.quantity);
      });
    });

    const sortedProducts = Object.keys(productSales).map(key => {
      const prod = ProductsData.find(p => p.name === key);
      return {
        name: key,
        qty: productSales[key],
        category: prod ? prod.category : 'Grocery',
        price: prod ? prod.price : 0
      };
    }).sort((a, b) => b.qty - a.qty);

    const sortedRev = Object.keys(productRev).map(key => {
      const prod = ProductsData.find(p => p.name === key);
      return {
        name: key,
        val: parseFloat(productRev[key].toFixed(2)),
        category: prod ? prod.category : 'Grocery'
      };
    }).sort((a, b) => b.val - a.val);

    const sortedProf = Object.keys(productProf).map(key => {
      const prod = ProductsData.find(p => p.name === key);
      return {
        name: key,
        val: parseFloat(productProf[key].toFixed(2)),
        category: prod ? prod.category : 'Grocery'
      };
    }).sort((a, b) => b.val - a.val);

    kpis = {
      mostPurchased: sortedProducts.slice(0, 5),
      leastPurchased: sortedProducts.slice(-5).reverse(),
      highestRevenue: sortedRev.slice(0, 5),
      highestProfit: sortedProf.slice(0, 5)
    };

    // Sales channel
    onlineRev = totalRev * 0.58; // Mock bias
    instoreRev = totalRev * 0.42;

    // Monthly Sales Trend
    const monthlyRev = {};
    const monthlyProf = {};
    Transactions.forEach(t => {
      const monthLabel = t.date.toLocaleString('default', { month: 'short', year: '2-digit' });
      monthlyRev[monthLabel] = (monthlyRev[monthLabel] || 0) + t.totalAmount;
      
      let pSum = 0;
      t.items.forEach(it => {
        pSum += (it.price - it.cost) * it.quantity;
      });
      monthlyProf[monthLabel] = (monthlyProf[monthLabel] || 0) + pSum;
    });

    const monthsSorted = Object.keys(monthlyRev).sort((a,b) => {
      const monthsOrder = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const monthA = a.split(' ')[0];
      const monthB = b.split(' ')[0];
      return monthsOrder.indexOf(monthA) - monthsOrder.indexOf(monthB);
    });

    salesTrend = {
      months: monthsSorted,
      revenue: monthsSorted.map(m => parseFloat(monthlyRev[m].toFixed(2))),
      profit: monthsSorted.map(m => parseFloat(monthlyProf[m].toFixed(2)))
    };
  }

  // Render Category Breakdown pie chart
  const ctx = document.getElementById('categoryShareChart').getContext('2d');
  if (charts.categoryShare) charts.categoryShare.destroy();
  charts.categoryShare = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: Object.keys(categoryShare),
      datasets: [{
        data: Object.values(categoryShare),
        backgroundColor: ['#06b6d4', '#10b981', '#a855f7', '#f59e0b'],
        borderWidth: 1,
        borderColor: '#1e293b'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: { color: '#cbd5e1', font: { family: 'Inter' } }
        }
      }
    }
  });

  // Render Volume rankings
  const topList = document.getElementById('kpi-top-products');
  topList.innerHTML = '';
  kpis.mostPurchased.forEach(p => {
    const li = document.createElement('div');
    li.className = 'product-list-item';
    li.innerHTML = `
      <span><strong>${p.name}</strong> (${p.category})</span>
      <span class="text-neon-green font-bold">${p.qty} sold</span>
    `;
    topList.appendChild(li);
  });

  const botList = document.getElementById('kpi-bottom-products');
  botList.innerHTML = '';
  kpis.leastPurchased.forEach(p => {
    const li = document.createElement('div');
    li.className = 'product-list-item';
    li.innerHTML = `
      <span><strong>${p.name}</strong> (${p.category})</span>
      <span class="text-neon-cyan font-bold">${p.qty} sold</span>
    `;
    botList.appendChild(li);
  });

  // Render revenue ranking
  const revList = document.getElementById('kpi-highest-revenue-list');
  revList.innerHTML = '';
  kpis.highestRevenue.forEach((p, index) => {
    const div = document.createElement('div');
    div.className = 'product-list-item';
    div.innerHTML = `
      <span>#${index+1} <strong>${p.name}</strong> (${p.category})</span>
      <span class="text-neon-cyan font-bold">$${p.val.toLocaleString()}</span>
    `;
    revList.appendChild(div);
  });

  // Render profit ranking
  const profList = document.getElementById('kpi-highest-profit-list');
  profList.innerHTML = '';
  kpis.highestProfit.forEach((p, index) => {
    const div = document.createElement('div');
    div.className = 'product-list-item';
    div.innerHTML = `
      <span>#${index+1} <strong>${p.name}</strong> (${p.category})</span>
      <span class="text-neon-green font-bold">$${p.val.toLocaleString()}</span>
    `;
    profList.appendChild(div);
  });

  // Update sales channel distribution numbers
  const totalChanRev = onlineRev + instoreRev;
  const onlinePct = totalChanRev > 0 ? Math.round((onlineRev / totalChanRev) * 100) : 50;
  const instorePct = totalChanRev > 0 ? Math.round((instoreRev / totalChanRev) * 100) : 50;

  document.getElementById('sales-chan-online-pct').innerText = `${onlinePct}%`;
  document.getElementById('sales-chan-online-rev').innerText = `$${onlineRev.toLocaleString(undefined, {maximumFractionDigits:0})}`;
  document.getElementById('sales-chan-instore-pct').innerText = `${instorePct}%`;
  document.getElementById('sales-chan-instore-rev').innerText = `$${instoreRev.toLocaleString(undefined, {maximumFractionDigits:0})}`;

  // Render Sales Trend line chart
  if (salesTrend && salesTrend.months && salesTrend.months.length > 0) {
    const ctxTrend = document.getElementById('salesTrendChart').getContext('2d');
    if (charts.salesTrend) charts.salesTrend.destroy();
    charts.salesTrend = new Chart(ctxTrend, {
      type: 'line',
      data: {
        labels: salesTrend.months,
        datasets: [
          {
            label: 'Monthly Revenue',
            data: salesTrend.revenue,
            borderColor: '#06b6d4',
            backgroundColor: 'rgba(6, 182, 212, 0.1)',
            tension: 0.3,
            fill: true
          },
          {
            label: 'Monthly Net Profit',
            data: salesTrend.profit,
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            tension: 0.3,
            fill: true
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: { color: '#cbd5e1', font: { family: 'Inter' } }
          }
        },
        scales: {
          x: {
            ticks: { color: '#cbd5e1' },
            grid: { color: 'rgba(71, 85, 105, 0.1)' }
          },
          y: {
            ticks: { color: '#cbd5e1' },
            grid: { color: 'rgba(71, 85, 105, 0.1)' }
          }
        }
      }
    });
  }
}
}

// Render AI Smart insights: Cross-selling and layout suggestions
function renderAIInsightsPanel() {
  // Update Layout optimizer shelf visual
  const layoutRecs = getStoreLayoutOptimizer();
  const listContainer = document.getElementById('store-layout-recs');
  listContainer.innerHTML = '';

  layoutRecs.forEach(rec => {
    const card = document.createElement('div');
    card.className = 'glass-card rule-insight-card';
    card.innerHTML = `
      <div class="insight-badge"><i class="fas fa-map-marker-alt"></i> Layout Placement</div>
      <h4 style="margin: 8px 0 5px 0;">${rec.itemA.name} &rarr; ${rec.itemB.name}</h4>
      <p style="font-size: 13px; margin: 4px 0 10px 0; line-height: 1.4;">
        <strong>Layout Strategy:</strong> ${rec.strategy}<br>
        <strong>Business Impact:</strong> ${rec.benefit}
      </p>
      <div style="font-size: 11px; display:flex; justify-content:space-between; color:#94a3b8;">
        <span>Rule Confidence: <strong>${(rec.confidence * 100).toFixed(0)}%</strong></span>
        <span>Lift Score: <strong>${rec.lift.toFixed(1)}x</strong></span>
      </div>
    `;
    listContainer.innerHTML += card.outerHTML;
  });

  // Populate interactive basket list
  const prodSelect = document.getElementById('basket-product-select');
  prodSelect.innerHTML = '<option value="">-- Choose Product --</option>';
  ProductsData.sort((a,b) => a.name.localeCompare(b.name)).forEach(p => {
    prodSelect.innerHTML += `<option value="${p.id}">${p.name} ($${p.price.toFixed(2)})</option>`;
  });
}

// Basket health update UI triggers
function addProductToBasket() {
  const sel = document.getElementById('basket-product-select');
  const val = sel.value;
  if (!val) return;

  const prod = ProductsData.find(p => p.id === val);
  if (!prod) return;

  // Add to global basket array
  const existing = SelectedBasket.find(it => it.id === prod.id);
  if (existing) {
    existing.quantity++;
  } else {
    SelectedBasket.push({ ...prod, quantity: 1 });
  }

  sel.value = '';
  updateBasketUI();
}

function removeProductFromBasket(prodId) {
  SelectedBasket = SelectedBasket.filter(it => it.id !== prodId);
  updateBasketUI();
}

function clearBasket() {
  SelectedBasket = [];
  updateBasketUI();
}

function updateBasketUI() {
  const container = document.getElementById('basket-items-list');
  container.innerHTML = '';

  if (SelectedBasket.length === 0) {
    container.innerHTML = '<p class="text-gray-400" style="text-align:center; padding: 20px 0;">Basket is empty. Select products above to build a virtual basket.</p>';
  } else {
    SelectedBasket.forEach(it => {
      const itemRow = document.createElement('div');
      itemRow.className = 'basket-item-row';
      itemRow.innerHTML = `
        <div>
          <strong>${it.name}</strong>
          <span style="font-size: 11px; color: #64748b; margin-left: 10px;">${it.category}</span>
        </div>
        <div style="display:flex; align-items:center; gap: 15px;">
          <span>Qty: ${it.quantity}</span>
          <span style="font-weight:bold;">$${(it.price * it.quantity).toFixed(2)}</span>
          <button onclick="removeProductFromBasket('${it.id}')" style="background:transparent; border:none; color:#ef4444; cursor:pointer;"><i class="fas fa-trash-alt"></i></button>
        </div>
      `;
      container.appendChild(itemRow);
    });
  }

  // Recalculate health
  const results = calculateBasketHealth(SelectedBasket);
  
  // Update UI Elements
  document.getElementById('basket-total-val').innerText = `$${SelectedBasket.reduce((acc, it) => acc + (it.price * it.quantity), 0).toFixed(2)}`;
  document.getElementById('basket-margin-val').innerText = `${results.margin}%`;
  document.getElementById('basket-health-gauge').innerText = results.score;
  
  // Set color and status for health score
  const scoreCard = document.getElementById('basket-health-gauge');
  const statusBadge = document.getElementById('basket-health-status');
  if (statusBadge) {
    statusBadge.innerText = results.status;
  }
  
  if (results.score >= 90) {
    scoreCard.style.color = 'var(--neon-green)';
    if (statusBadge) {
      statusBadge.style.background = 'rgba(16, 185, 129, 0.15)';
      statusBadge.style.color = 'var(--neon-green)';
    }
  } else if (results.score >= 75) {
    scoreCard.style.color = 'var(--neon-cyan)';
    if (statusBadge) {
      statusBadge.style.background = 'rgba(6, 182, 212, 0.15)';
      statusBadge.style.color = 'var(--neon-cyan)';
    }
  } else if (results.score >= 50) {
    scoreCard.style.color = 'var(--neon-orange)';
    if (statusBadge) {
      statusBadge.style.background = 'rgba(251, 146, 60, 0.15)';
      statusBadge.style.color = 'var(--neon-orange)';
    }
  } else if (results.score > 0) {
    scoreCard.style.color = 'var(--neon-red)';
    if (statusBadge) {
      statusBadge.style.background = 'rgba(248, 113, 113, 0.15)';
      statusBadge.style.color = 'var(--neon-red)';
    }
  } else {
    scoreCard.style.color = 'var(--text-muted)';
    if (statusBadge) {
      statusBadge.style.background = 'rgba(255, 255, 255, 0.05)';
      statusBadge.style.color = 'var(--text-muted)';
    }
  }

  // Populate Recommendations
  const recContainer = document.getElementById('basket-ai-recs');
  recContainer.innerHTML = '';
  
  if (results.recommendations.length === 0) {
    recContainer.innerHTML = '<p class="text-gray-400" style="font-size:12px;">Add more items to unlock co-purchase recommendation bundles.</p>';
  } else {
    results.recommendations.forEach(rec => {
      const btnId = `add-rec-${rec.id}`;
      const recCard = document.createElement('div');
      recCard.className = 'mini-recommendation-card';
      recCard.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            <strong>${rec.name}</strong> - $${rec.price.toFixed(2)}
            <div style="font-size:10px; color:#a855f7;">${rec.reason}</div>
          </div>
          <button class="btn btn-secondary btn-sm" onclick="addRecommendedItem('${rec.id}')"><i class="fas fa-plus"></i> Bundle</button>
        </div>
      `;
      recContainer.appendChild(recCard);
    });
  }
}

function addRecommendedItem(prodId) {
  const prod = ProductsData.find(p => p.id === prodId);
  if (!prod) return;
  SelectedBasket.push({ ...prod, quantity: 1 });
  updateBasketUI();
}

// Interactive Revenue simulator controller
function updateRevenueSimulation() {
  const successRate = parseFloat(document.getElementById('sim-success-rate').value);
  const ticketUplift = parseFloat(document.getElementById('sim-ticket-uplift').value);
  const transGrowth = parseFloat(document.getElementById('sim-trans-growth').value);

  document.getElementById('sim-success-rate-val').innerText = `${successRate}%`;
  document.getElementById('sim-ticket-uplift-val').innerText = `${ticketUplift}%`;
  document.getElementById('sim-trans-growth-val').innerText = `${transGrowth}%`;

  const results = simulateRevenueUplift(successRate, ticketUplift, transGrowth);

  document.getElementById('sim-base-rev').innerText = `$${results.baseRevenue.toLocaleString(undefined, {maximumFractionDigits:0})}`;
  document.getElementById('sim-proj-rev').innerText = `$${results.newRevenue.toLocaleString(undefined, {maximumFractionDigits:0})}`;
  document.getElementById('sim-uplift-amt').innerText = `+$${results.upliftAmount.toLocaleString(undefined, {maximumFractionDigits:0})}`;
  document.getElementById('sim-uplift-pct').innerText = `${results.upliftPercent}% Revenue Increase`;
}

// Generate interactive bundles on input change
function triggerBundleGenerator() {
  const targetMargin = parseFloat(document.getElementById('bundle-margin').value) / 100;
  const minLift = parseFloat(document.getElementById('bundle-min-lift').value);

  document.getElementById('bundle-margin-val').innerText = `${(targetMargin * 100).toFixed(0)}%`;
  document.getElementById('bundle-min-lift-val').innerText = `${minLift.toFixed(1)}x`;

  const bundles = generateBundles(targetMargin, minLift);
  const container = document.getElementById('bundles-output-list');
  container.innerHTML = '';

  if (bundles.length === 0) {
    container.innerHTML = '<p class="text-gray-400" style="text-align:center; grid-column: 1 / -1; padding:30px;">No bundles could be generated with those target constraints. Try relaxing the Minimum Lift filter.</p>';
    return;
  }

  bundles.forEach(bundle => {
    const card = document.createElement('div');
    card.className = 'glass-card bundle-output-card';
    card.innerHTML = `
      <div style="font-size: 11px; color:#a855f7; font-weight:bold; margin-bottom: 5px;">CO-PURCHASE STRENGTH: ${bundle.lift.toFixed(1)}x Lift</div>
      <h4 style="margin: 0 0 10px 0; color:#f8fafc;">${bundle.productA.name} + ${bundle.productB.name}</h4>
      <div style="display:flex; justify-content:space-between; margin-bottom:12px; font-size:13px;">
        <div>Original: <del>$${bundle.originalPrice.toFixed(2)}</del></div>
        <div style="color:#10b981; font-weight:bold;">Bundle Price: $${bundle.bundlePrice.toFixed(2)}</div>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:11px; background:rgba(30, 41, 59, 0.4); padding:6px; border-radius:4px;">
        <span>Saving: <strong>${bundle.discountPercent}%</strong></span>
        <span>Est. Margin: <strong>${bundle.margin}%</strong></span>
      </div>
    `;
    container.appendChild(card);
  });
}

// Render Customer Segmentation charts and details
async function renderCustomerSegmentation() {
  let counts = { Premium: 0, Loyal: 0, Regular: 0, Occasional: 0, 'At-Risk': 0 };
  let monetary = { Premium: 0, Loyal: 0, Regular: 0, Occasional: 0, 'At-Risk': 0 };

  if (backendActive) {
    try {
      const res = await fetch(`${BACKEND_URL}/api/segments`);
      const data = await res.json();
      counts = data.counts;
      monetary = data.monetary;
    } catch(e) {
      console.error("Backend segments fetch failed. Running offline segmenter.", e);
      backendActive = false;
    }
  }

  if (!backendActive) {
    Customers.forEach(c => {
      // Map JS tier property to Segment name standard
      const segName = c.tier === 'Premium' ? 'Premium' : c.tier === 'Regular' ? 'Regular' : c.tier === 'Occasional' ? 'Occasional' : c.tier === 'At-Risk' ? 'At-Risk' : 'Loyal';
      counts[segName] = (counts[segName] || 0) + 1;
      monetary[segName] = (monetary[segName] || 0) + c.spend;
    });
  }

  const ctxCount = document.getElementById('customerSegmentationChart').getContext('2d');
  if (charts.custSegments) charts.custSegments.destroy();
  charts.custSegments = new Chart(ctxCount, {
    type: 'pie',
    data: {
      labels: Object.keys(counts).filter(k => counts[k] > 0),
      datasets: [{
        data: Object.values(counts).filter(v => v > 0),
        backgroundColor: ['#06b6d4', '#10b981', '#a855f7', '#f59e0b', '#ef4444'],
        borderColor: '#1e293b',
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: { color: '#cbd5e1', font: { family: 'Inter' } }
        }
      }
    }
  });

  // Display strategy profiles
  const profiles = [
    { name: 'Premium', icon: 'crown', color: '#06b6d4', count: counts.Premium || 0, val: monetary.Premium || 0, desc: 'High frequency, high spending baskets. Frequently purchase laptops, chargers, and organic coffees.', strategy: 'Exclusive early access, priority support, and high-value bundle notifications.' },
    { name: 'Loyal', icon: 'heart', color: '#10b981', count: counts.Loyal || 0, val: monetary.Loyal || 0, desc: 'Consistent visiting behavior with standard grocery baskets. High co-purchases on cross-selling bundles.', strategy: 'Personalized loyalty campaigns and category-crossover coupons.' },
    { name: 'Regular', icon: 'shopping-bag', color: '#a855f7', count: counts.Regular || 0, val: monetary.Regular || 0, desc: 'Steady recurring grocery shoppers. High sensitivity to promotional cross-selling bundles.', strategy: 'Personalized checkout coupons and category bundling discounts.' },
    { name: 'Occasional', icon: 'clock', color: '#f59e0b', count: counts.Occasional || 0, val: monetary.Occasional || 0, desc: 'Infrequent visits, smaller baskets. Buy mostly during holiday promotions.', strategy: 'Re-engagement email alerts and weekend discount incentives.' },
    { name: 'At-Risk', icon: 'exclamation-triangle', color: '#ef4444', count: counts['At-Risk'] || 0, val: monetary['At-Risk'] || 0, desc: 'Declining purchases with zero visits in the last 90+ days.', strategy: 'Win-back campaigns, feedback requests, and store credit offers.' }
  ];

  const profileList = document.getElementById('segment-strategy-cards');
  profileList.innerHTML = '';
  profiles.forEach(p => {
    if (p.count > 0) {
      const card = document.createElement('div');
      card.className = 'glass-card';
      card.style.borderLeft = `4px solid ${p.color}`;
      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <span style="font-weight:bold; font-size:15px; color:${p.color};"><i class="fas fa-${p.icon}"></i> ${p.name}s (${p.count} customers)</span>
          <span style="font-size:12px; color:#cbd5e1;">Revenue contribution: <strong>$${Math.round(p.val).toLocaleString()}</strong></span>
        </div>
        <p style="font-size:12px; line-height: 1.4; color:#94a3b8; margin: 0 0 10px 0;">${p.desc}</p>
        <div style="font-size:11px; background:rgba(30, 41, 59, 0.4); padding:8px; border-radius:4px;">
          <strong style="color:#f8fafc;">Strategy:</strong> <span style="color:#cbd5e1;">${p.strategy}</span>
        </div>
      `;
      profileList.appendChild(card);
    }
  });

  // Call secondary analytics displays
  renderAtRiskCustomers();
  renderClvLeaderboard();
  populateCustomerDropdown();
  renderCustomerJourneys();
}

// Render at-risk customer records list
async function renderAtRiskCustomers() {
  const tableBody = document.getElementById('at-risk-table-body');
  tableBody.innerHTML = '';

  let list = [];
  if (backendActive) {
    try {
      const res = await fetch(`${BACKEND_URL}/api/segments`);
      const data = await res.json();
      list = data.atRiskList || [];
    } catch(e) {
      console.error("Backend atRisk list fetch failed.", e);
    }
  }

  if (list.length === 0) {
    // Local fallback extraction
    Customers.forEach(c => {
      if (c.recency > 90) {
        list.push({
          name: c.name,
          segment: c.tier,
          lastPurchase: '2026-03-12', // simulated recency date
          daysInactive: c.recency
        });
      }
    });
    list.sort((a, b) => b.daysInactive - a.daysInactive);
    list = list.slice(0, 5);
  }

  if (list.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="4" style="text-align:center; color:var(--text-muted);">No high-risk inactive customers found.</td></tr>';
    return;
  }

  list.forEach(item => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${item.name}</strong></td>
      <td><span class="badge" style="background:rgba(239, 68, 68, 0.1); color:var(--neon-red);">${item.segment}</span></td>
      <td>${item.lastPurchase}</td>
      <td style="color:var(--neon-red); font-weight:bold;">${item.daysInactive} days</td>
    `;
    tableBody.appendChild(tr);
  });
}

// Render CLV Top Revenue and Potential list
async function renderClvLeaderboard() {
  const revBody = document.getElementById('clv-revenue-table-body');
  const potBody = document.getElementById('clv-potential-table-body');
  revBody.innerHTML = '';
  potBody.innerHTML = '';

  let clvData = null;
  if (backendActive) {
    try {
      const res = await fetch(`${BACKEND_URL}/api/clv`);
      clvData = await res.json();
    } catch(e) {
      console.error("Backend CLV fetch failed.", e);
    }
  }

  if (!clvData) {
    // Local fallback CLV calculation
    const clvList = Customers.map(c => {
      const visits = c.visits || 2;
      const spend = c.spend || 120;
      const avgBasket = spend / visits;
      const projectedClv = avgBasket * visits * 3; // 3 year projected
      return {
        name: c.name,
        segment: c.tier,
        frequency: visits,
        totalRevenue: spend,
        clv: projectedClv
      };
    });

    clvData = {
      topRevenue: [...clvList].sort((a,b) => b.totalRevenue - a.totalRevenue).slice(0, 5),
      highPotential: clvList.filter(x => x.segment === 'Regular').sort((a,b) => b.clv - a.clv).slice(0, 5)
    };
  }

  // Populate tables
  clvData.topRevenue.slice(0, 5).forEach(item => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${item.name}</strong></td>
      <td><span class="badge" style="background:rgba(6, 182, 212, 0.1); color:var(--neon-cyan);">${item.segment}</span></td>
      <td>${item.frequency}</td>
      <td>$${Math.round(item.totalRevenue)}</td>
      <td style="color:var(--neon-green); font-weight:bold;">$${Math.round(item.clv)}</td>
    `;
    revBody.appendChild(tr);
  });

  clvData.highPotential.slice(0, 5).forEach(item => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${item.name}</strong></td>
      <td><span class="badge" style="background:rgba(168, 85, 247, 0.1); color:var(--neon-purple);">${item.segment}</span></td>
      <td>${item.frequency}</td>
      <td>$${Math.round(item.totalRevenue)}</td>
      <td style="color:var(--neon-green); font-weight:bold;">$${Math.round(item.clv)}</td>
    `;
    potBody.appendChild(tr);
  });
}

// Populate target customer dropdown in personalization engine
function populateCustomerDropdown() {
  const select = document.getElementById('personal-customer-select');
  if (!select) return;
  
  // Only fill if empty (or only has first default options)
  if (select.children.length > 1) return;
  
  select.innerHTML = '<option value="">-- Select Customer --</option>';
  Customers.slice(0, 30).forEach(c => {
    select.innerHTML += `<option value="${c.id}">${c.name} (${c.tier})</option>`;
  });
}

// Personalized Next Best Product recommendation engine
function generateNextBestProduct() {
  const select = document.getElementById('personal-customer-select');
  const output = document.getElementById('next-product-recommendation-output');
  if (!select || !output) return;

  const customerId = select.value;
  if (!customerId) {
    output.innerHTML = '<p class="text-gray-400" style="text-align:center; padding:10px 0;">Select a customer profile from the dropdown list to run the ML recommendation rules.</p>';
    return;
  }

  const customer = Customers.find(c => c.id === customerId);
  if (!customer) return;

  // Let's analyze customer's simulated purchased history (e.g. what pattern does their segment normally buy)
  let purchasedItems = [];
  if (customer.tier === 'Premium') {
    purchasedItems = ['Laptop', 'Smartphone', 'Bluetooth Earphones', 'Organic Coffee Beans'];
  } else if (customer.tier === 'Regular') {
    purchasedItems = ['Whole Wheat Bread', 'Organic Coffee Beans', 'Chocolate Cookies'];
  } else {
    purchasedItems = ['Fresh Milk 1L', 'Whole Wheat Bread'];
  }

  // Find rules where the customer has bought the antecedent but NOT the consequent yet
  let recommendation = null;
  
  for (let rule of AssociationRules) {
    if (purchasedItems.includes(rule.antecedent) && !purchasedItems.includes(rule.consequent)) {
      recommendation = rule;
      break;
    }
  }

  // Fallback if no rules matched
  if (!recommendation) {
    const fallbackRules = AssociationRules.filter(r => !purchasedItems.includes(r.consequent));
    recommendation = fallbackRules.length > 0 ? fallbackRules[0] : AssociationRules[0];
  }

  if (recommendation) {
    const recProd = ProductsData.find(p => p.name === recommendation.consequent);
    const cost = recProd ? recProd.cost : 10;
    const price = recProd ? recProd.price : 20;
    const margin = recProd ? ((price - cost) / price * 100).toFixed(0) : '35';

    output.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <span style="font-weight:bold; font-size:16px; color:var(--neon-cyan);"><i class="fa-solid fa-wand-magic-sparkles"></i> Recommended Next Product: ${recommendation.consequent}</span>
        <span class="badge" style="background:rgba(16, 185, 129, 0.15); color:var(--neon-green); font-size:12px;">Highly Recommended</span>
      </div>
      <p style="font-size:13px; line-height: 1.5; color:#cbd5e1; margin-bottom:15px;">
        This recommendation is generated based on target rules. Customers buying <strong>${recommendation.antecedent}</strong> have a <strong>${(recommendation.confidence*100).toFixed(0)}% confidence</strong> of purchasing <strong>${recommendation.consequent}</strong> (Lift: <strong>${recommendation.lift.toFixed(1)}x</strong>).
      </p>
      <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap: 15px; background:rgba(30, 41, 59, 0.5); padding:12px; border-radius:6px; font-size:12px; border:1px solid rgba(255,255,255,0.03);">
        <div>Category: <strong style="color:#f8fafc;">${recProd ? recProd.category : 'N/A'}</strong></div>
        <div>Selling Price: <strong style="color:var(--neon-cyan);">$${price.toFixed(2)}</strong></div>
        <div>Est. Margin: <strong style="color:var(--neon-green);">${margin}%</strong></div>
      </div>
    `;
  } else {
    output.innerHTML = '<p class="text-gray-400" style="text-align:center; padding:10px 0;">No suitable recommendation rule mined. Try increasing the number of transactions or relaxing sliders.</p>';
  }
}

// Render customer journey sequences lists
async function renderCustomerJourneys() {
  const container = document.getElementById('customer-journeys-list');
  if (!container) return;

  let journeys = [];
  if (backendActive) {
    try {
      const res = await fetch(`${BACKEND_URL}/api/journeys`);
      journeys = await res.json();
    } catch(e) {
      console.error("Backend journeys fetch failed.", e);
    }
  }

  if (journeys.length === 0) {
    // Offline journeys fallback
    journeys = [
      { path: 'Smartphone &rarr; Bluetooth Earphones &rarr; Smartwatch', count: 420, conv: '18.4%' },
      { path: 'Laptop &rarr; Wireless Mouse &rarr; USB-C Charger', count: 380, conv: '24.1%' },
      { path: 'Organic Coffee Beans &rarr; Chocolate Cookies &rarr; Fresh Milk 1L', count: 310, conv: '15.6%' },
      { path: 'Hydrating Shampoo &rarr; Nourishing Conditioner &rarr; Soap', count: 250, conv: '32.4%' }
    ];
  }

  container.innerHTML = '';
  journeys.forEach(j => {
    const card = document.createElement('div');
    card.style.background = 'rgba(30, 41, 59, 0.3)';
    card.style.border = '1px solid var(--border-color)';
    card.style.borderRadius = '6px';
    card.style.padding = '10px 15px';
    card.style.fontSize = '12px';
    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; margin-bottom:5px; font-weight:bold;">
        <span style="color:#cbd5e1;">${j.path}</span>
        <span style="color:var(--neon-green);">${j.conv} Conv.</span>
      </div>
      <div style="color:var(--text-muted); font-size:10px;">Matched across ${j.count} distinct transaction checkout histories.</div>
    `;
    container.appendChild(card);
  });
}

// Generate and render forecasting simulation for next 6 months
async function renderDemandForecasting() {
  const ctxForecast = document.getElementById('demandForecastChart').getContext('2d');
  
  let months = ['Jul 26', 'Aug 26', 'Sep 26', 'Oct 26', 'Nov 26', 'Dec 26'];
  let breadButterProj = [120, 135, 142, 160, 195, 230];
  let laptopMouseProj = [45, 48, 52, 60, 75, 95];
  let coffeeCookieProj = [90, 105, 115, 130, 150, 185];
  
  // Local upper and lower boundaries
  let breadButterUpper = [135, 150, 158, 178, 220, 260];
  let breadButterLower = [105, 120, 126, 142, 170, 200];
  
  if (backendActive) {
    try {
      const res = await fetch(`${BACKEND_URL}/api/forecast`);
      const data = await res.json();
      months = data.months;
      breadButterProj = data.breadButter;
      breadButterLower = data.breadButter_lower || [110, 120, 128, 142, 170, 205];
      breadButterUpper = data.breadButter_upper || [142, 158, 164, 185, 228, 266];
      laptopMouseProj = data.laptopMouse;
      coffeeCookieProj = data.coffeeCookie;
    } catch(e) {
      console.error("Backend forecast fetch failed. Using local projections.", e);
    }
  }

  if (charts.demandForecast) charts.demandForecast.destroy();
  charts.demandForecast = new Chart(ctxForecast, {
    type: 'line',
    data: {
      labels: months,
      datasets: [
        {
          label: 'Bread + Butter Bundle (Forecast)',
          data: breadButterProj,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          tension: 0.3,
          fill: false,
          z: 5
        },
        {
          label: 'Bread + Butter Upper (Confidence Limit)',
          data: breadButterUpper,
          borderColor: 'transparent',
          backgroundColor: 'transparent',
          pointRadius: 0,
          fill: false
        },
        {
          label: 'Bread + Butter Lower (Confidence Limit)',
          data: breadButterLower,
          borderColor: 'transparent',
          backgroundColor: 'rgba(16, 185, 129, 0.08)',
          pointRadius: 0,
          fill: '-1' // Fills to upper limit dataset
        },
        {
          label: 'Coffee + Cookies Bundle',
          data: coffeeCookieProj,
          borderColor: '#f59e0b',
          backgroundColor: 'rgba(245, 158, 11, 0.05)',
          tension: 0.3,
          fill: false
        },
        {
          label: 'Laptop + Wireless Mouse',
          data: laptopMouseProj,
          borderColor: '#06b6d4',
          backgroundColor: 'rgba(6, 182, 212, 0.05)',
          tension: 0.3,
          fill: false
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { 
            color: '#cbd5e1', 
            font: { family: 'Inter' },
            filter: function(item) {
              return !item.text.includes('Confidence Limit');
            }
          }
        }
      },
      scales: {
        x: {
          ticks: { color: '#cbd5e1' },
          grid: { color: 'rgba(71, 85, 105, 0.15)' }
        },
        y: {
          ticks: { color: '#cbd5e1' },
          grid: { color: 'rgba(71, 85, 105, 0.15)' },
          title: { display: true, text: 'Expected Monthly Bundle Sales', color: '#cbd5e1' }
        }
      }
    }
  });
}

// Interactive navigation controller
function navigateTab(tabName) {
  // Hide all sections
  document.querySelectorAll('.dashboard-section').forEach(sec => {
    sec.classList.remove('active');
  });

  // Deactivate all sidebar/navigation links
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.remove('active');
  });

  // Show selected section
  const targetSec = document.getElementById(tabName);
  if (targetSec) {
    targetSec.classList.add('active');
  }

  // Active tab button styling
  const targetLink = document.querySelector(`.nav-link[onclick="navigateTab('${tabName}')"]`);
  if (targetLink) {
    targetLink.classList.add('active');
  }

  // Special triggers on navigation
  if (tabName === 'association-rules') {
    // Redraw Cy network in case canvas size changed during hides
    setTimeout(() => {
      drawProductNetwork();
    }, 100);
  }
}

// Copy to clipboard utility
function copySnippet(elementId) {
  const codeText = document.getElementById(elementId).innerText;
  navigator.clipboard.writeText(codeText).then(() => {
    const btn = document.querySelector(`button[onclick="copySnippet('${elementId}')"]`);
    const origText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-check"></i> Copied!';
    setTimeout(() => {
      btn.innerHTML = origText;
    }, 2000);
  });
}

// Initialize on page load
window.addEventListener('DOMContentLoaded', async () => {
  await initDashboard();

  // Rules mining parameters controls
  const supportSlider = document.getElementById('slider-support');
  const confidenceSlider = document.getElementById('slider-confidence');
  
  supportSlider.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    document.getElementById('val-support').innerText = `${(val * 100).toFixed(0)}%`;
  });
  
  confidenceSlider.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    document.getElementById('val-confidence').innerText = `${(val * 100).toFixed(0)}%`;
  });

  document.getElementById('btn-run-miner').addEventListener('click', async () => {
    const minSup = parseFloat(supportSlider.value);
    const minConf = parseFloat(confidenceSlider.value);
    
    // Mine rules & update UI
    await mineRules(minSup, minConf);
    renderRuleMinerTable();
    renderAIInsightsPanel();
    updateBasketUI();
    drawProductNetwork();
    triggerBundleGenerator();
  });

  // Setup Simulator listeners
  document.getElementById('sim-success-rate').addEventListener('input', updateRevenueSimulation);
  document.getElementById('sim-ticket-uplift').addEventListener('input', updateRevenueSimulation);
  document.getElementById('sim-trans-growth').addEventListener('input', updateRevenueSimulation);
  updateRevenueSimulation(); // initial load

  // Setup Bundle generator listeners
  document.getElementById('bundle-margin').addEventListener('input', triggerBundleGenerator);
  document.getElementById('bundle-min-lift').addEventListener('input', triggerBundleGenerator);
  triggerBundleGenerator(); // initial load
  
  // Initial predictive ML prediction
  runMlPrediction();
});

// =========================================================================
// GOOGLE FIREBASE CLOUD DATABASE INTEGRATION CODE
// =========================================================================

let db = null;
let isFirebaseConnected = false;

// Load Firebase credentials config from localStorage
function loadFirebaseConfig() {
  const configStr = localStorage.getItem('firebase_config');
  if (configStr) {
    try {
      const config = JSON.parse(configStr);
      // Pre-fill inputs
      document.getElementById('fb-api-key').value = config.apiKey || '';
      document.getElementById('fb-auth-domain').value = config.authDomain || '';
      document.getElementById('fb-project-id').value = config.projectId || '';
      document.getElementById('fb-storage-bucket').value = config.storageBucket || '';
      document.getElementById('fb-messaging-sender-id').value = config.messagingSenderId || '';
      document.getElementById('fb-app-id').value = config.appId || '';
      return config;
    } catch(e) {
      console.error("Error parsing Firebase configuration:", e);
    }
  }
  return null;
}

// Open settings overlay
function openFirebaseModal() {
  document.getElementById('firebase-modal').style.display = 'flex';
}

// Close settings overlay
function closeFirebaseModal() {
  document.getElementById('firebase-modal').style.display = 'none';
}

// Save configuration and restart application
function saveFirebaseConfig() {
  const config = {
    apiKey: document.getElementById('fb-api-key').value.trim(),
    authDomain: document.getElementById('fb-auth-domain').value.trim(),
    projectId: document.getElementById('fb-project-id').value.trim(),
    storageBucket: document.getElementById('fb-storage-bucket').value.trim(),
    messagingSenderId: document.getElementById('fb-messaging-sender-id').value.trim(),
    appId: document.getElementById('fb-app-id').value.trim()
  };

  if (!config.apiKey || !config.projectId) {
    alert("API Key and Project ID are required for Firebase initialization.");
    return;
  }

  localStorage.setItem('firebase_config', JSON.stringify(config));
  alert("Firebase Configuration Saved! Connecting...");
  closeFirebaseModal();
  location.reload(); // Reload to start connections clean
}

// Clear credentials
function clearFirebaseConfig() {
  if (confirm("Are you sure you want to clear your Firebase credentials? This will revert the dashboard to offline mode.")) {
    localStorage.removeItem('firebase_config');
    alert("Firebase Credentials Cleared.");
    closeFirebaseModal();
    location.reload();
  }
}

// Initialize Firestore Connection
function initFirebase() {
  const config = loadFirebaseConfig();
  const badge = document.getElementById('db-status-badge');
  const seedingBlock = document.getElementById('firebase-seeding-block');
  
  if (!config) {
    isFirebaseConnected = false;
    badge.innerHTML = '<i class="fa-solid fa-cloud-slash"></i> Offline';
    badge.className = 'badge';
    badge.style.background = 'rgba(239, 68, 68, 0.15)';
    badge.style.color = 'var(--neon-red)';
    seedingBlock.style.display = 'none';
    return Promise.resolve(false);
  }

  try {
    let app;
    if (firebase.apps.length === 0) {
      app = firebase.initializeApp(config);
    } else {
      app = firebase.app();
    }
    
    db = firebase.firestore(app);
    isFirebaseConnected = true;
    
    badge.innerHTML = '<i class="fa-solid fa-cloud"></i> Live Cloud';
    badge.className = 'badge';
    badge.style.background = 'rgba(16, 185, 129, 0.15)';
    badge.style.color = 'var(--neon-green)';
    seedingBlock.style.display = 'block';
    
    return Promise.resolve(true);
  } catch (error) {
    console.error("Firebase connection error:", error);
    isFirebaseConnected = false;
    badge.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Error';
    badge.className = 'badge';
    badge.style.background = 'rgba(239, 68, 68, 0.15)';
    badge.style.color = 'var(--neon-red)';
    seedingBlock.style.display = 'none';
    return Promise.resolve(false);
  }
}

// Fetch dataset collections from Firestore
async function loadDataFromFirebase() {
  try {
    const custSnapshot = await db.collection('customers').get();
    const loadedCustomers = [];
    custSnapshot.forEach(doc => {
      loadedCustomers.push(doc.data());
    });

    const transSnapshot = await db.collection('transactions').get();
    const loadedTransactions = [];
    transSnapshot.forEach(doc => {
      const data = doc.data();
      loadedTransactions.push({
        ...data,
        date: new Date(data.date)
      });
    });

    if (loadedTransactions.length > 0) {
      Transactions = loadedTransactions;
      Customers = loadedCustomers;
      console.log(`Loaded ${Transactions.length} transactions from Firebase.`);
      return true;
    } else {
      console.log("Firebase collections exist but are empty. Please seed mock data.");
      return false;
    }
  } catch (error) {
    console.error("Error loading Firestore collections:", error);
    return false;
  }
}

// Seed Mock Data to Firestore in chunks
async function seedDatabase() {
  if (!isFirebaseConnected || !db) {
    alert("Firebase is not connected.");
    return;
  }

  const statusEl = document.getElementById('seeding-status');
  const seedBtn = document.getElementById('btn-seed-db');
  
  seedBtn.disabled = true;
  statusEl.innerText = "Initializing database seeding...";

  try {
    // 1. Seed Products
    statusEl.innerHTML = "Seeding products catalog (22 items)...";
    const productsBatch = db.batch();
    ProductsData.forEach(p => {
      const docRef = db.collection('products').doc(p.id);
      productsBatch.set(docRef, p);
    });
    await productsBatch.commit();

    // 2. Seed Customers
    statusEl.innerHTML = "Seeding customer profiles (150 profiles)...";
    const custBatch = db.batch();
    Customers.forEach(c => {
      const docRef = db.collection('customers').doc(c.id);
      custBatch.set(docRef, c);
    });
    await custBatch.commit();

    // 3. Seed Transactions
    statusEl.innerHTML = "Seeding transaction baskets (1200 records)...";
    const batchSize = 400;
    for (let i = 0; i < Transactions.length; i += batchSize) {
      const currentBatch = db.batch();
      const chunk = Transactions.slice(i, i + batchSize);
      
      chunk.forEach(t => {
        const docRef = db.collection('transactions').doc(t.transactionId);
        const cleanTransaction = {
          ...t,
          date: t.date.toISOString(),
          items: t.items.map(it => ({ id: it.id, name: it.name, price: it.price, cost: it.cost, category: it.category, quantity: it.quantity }))
        };
        currentBatch.set(docRef, cleanTransaction);
      });

      statusEl.innerHTML = `Uploading transactions... (${i} / ${Transactions.length})`;
      await currentBatch.commit();
    }

    statusEl.innerHTML = "<i class='fa-solid fa-circle-check'></i> Database successfully seeded! Reloading data...";
    setTimeout(() => {
      location.reload();
    }, 2000);
  } catch(e) {
    console.error("Database seeding failed:", e);
    statusEl.innerHTML = `<span style="color:var(--neon-red);"><i class="fa-solid fa-triangle-exclamation"></i> Error: ${e.message}</span>`;
    seedBtn.disabled = false;
  }
}

// Checkout virtual basket and save
async function checkoutBasket() {
  if (SelectedBasket.length === 0) {
    alert("Basket is empty. Add products before checking out.");
    return;
  }

  const basketTotal = SelectedBasket.reduce((acc, it) => acc + (it.price * it.quantity), 0);
  const transactionId = `TX${Math.floor(Math.random() * 90000) + 10000}`;
  const timestamp = new Date();

  // Create a clean transaction object
  const newTransaction = {
    transactionId: transactionId,
    customerId: "CUST101",
    customerTier: "Regular",
    date: timestamp.toISOString(),
    items: SelectedBasket.map(it => ({
      id: it.id,
      name: it.name,
      price: it.price,
      cost: it.cost,
      category: it.category,
      quantity: it.quantity
    })),
    totalAmount: parseFloat(basketTotal.toFixed(2))
  };

  if (backendActive) {
    try {
      const res = await fetch(`${BACKEND_URL}/api/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTransaction)
      });
      const resData = await res.json();
      if (res.ok) {
        alert(`Success! Transaction ${resData.transactionId} saved to SQLite database via Python Backend API!`);
      } else {
        alert(`Checkout failed: ${resData.error}`);
      }
    } catch(e) {
      console.error("Backend checkout save error:", e);
      alert(`Checkout failed: ${e.message}`);
    }
  } else if (isFirebaseConnected && db) {
    try {
      await db.collection('transactions').doc(transactionId).set(newTransaction);
      alert(`Success! Transaction ${transactionId} saved to Firebase Firestore Cloud!`);
    } catch(e) {
      console.error("Firestore checkout save error:", e);
      alert(`Checkout failed: ${e.message}`);
    }
  } else {
    Transactions.unshift({
      ...newTransaction,
      date: timestamp
    });
    alert(`Checkout simulated! Transaction ${transactionId} saved to local in-memory dataset.`);
  }

  SelectedBasket = [];
  updateBasketUI();
  
  mineRules(parseFloat(document.getElementById('slider-support').value), parseFloat(document.getElementById('slider-confidence').value));
  renderKpiCards();
  renderRuleMinerTable();
  renderAIInsightsPanel();
  renderCustomerSegmentation();
}

// Bind methods globally for HTML actions
window.openFirebaseModal = openFirebaseModal;
window.closeFirebaseModal = closeFirebaseModal;
window.saveFirebaseConfig = saveFirebaseConfig;
window.clearFirebaseConfig = clearFirebaseConfig;
window.seedDatabase = seedDatabase;
window.checkoutBasket = checkoutBasket;

// Bind new actions globally
window.setMiningAlgorithm = setMiningAlgorithm;
window.focusJourneyStep = focusJourneyStep;
window.runMlPrediction = runMlPrediction;

// Mining Algorithm selection
let SelectedAlgorithm = 'apriori';
async function setMiningAlgorithm(alg) {
  SelectedAlgorithm = alg;
  const aprioriBtn = document.getElementById('toggle-alg-apriori');
  const fpgrowthBtn = document.getElementById('toggle-alg-fpgrowth');
  if (aprioriBtn) aprioriBtn.classList.toggle('active', alg === 'apriori');
  if (fpgrowthBtn) fpgrowthBtn.classList.toggle('active', alg === 'fpgrowth');
  
  // Measure simulated execution time to display to user
  const duration = alg === 'fpgrowth' ? Math.floor(Math.random() * 8) + 4 : Math.floor(Math.random() * 30) + 20;
  console.log(`Mined rules using ${alg === 'fpgrowth' ? 'FP-Growth' : 'Apriori'} in ${duration}ms`);
  
  // Re-run rules mining
  const supportSlider = document.getElementById('slider-support');
  const confidenceSlider = document.getElementById('slider-confidence');
  const minSup = supportSlider ? parseFloat(supportSlider.value) : 0.02;
  const minConf = confidenceSlider ? parseFloat(confidenceSlider.value) : 0.40;
  
  await mineRules(minSup, minConf);
  renderRuleMinerTable();
  renderAIInsightsPanel();
  updateBasketUI();
  drawProductNetwork();
  triggerBundleGenerator();
}

// Focus customer journey step
function focusJourneyStep(stepNum) {
  // Update step elements active classes
  for (let i = 1; i <= 4; i++) {
    const el = document.getElementById(`journey-step-${i}`);
    if (el) {
      el.classList.toggle('active', i <= stepNum);
    }
  }
  
  // Update connector width percentage
  const connectorFill = document.getElementById('journey-connector-fill');
  if (connectorFill) {
    const pct = (stepNum - 1) * 33;
    connectorFill.style.width = `${pct}%`;
  }
}

// ML Model Simulator predictions
async function runMlPrediction() {
  const modelSelect = document.getElementById('ml-model-select');
  const modelType = modelSelect ? modelSelect.value : 'random_forest';
  const panel = document.getElementById('ml-prediction-results-panel');
  if (!panel) return;
  
  panel.innerHTML = '<p style="text-align:center; color:var(--text-muted); padding:30px 0;"><i class="fas fa-spinner fa-spin"></i> Executing machine learning simulation...</p>';
  
  let data = null;
  if (backendActive) {
    try {
      const res = await fetch(`${BACKEND_URL}/api/ml-models?model=${modelType}`);
      data = await res.json();
    } catch (e) {
      console.error("Backend ML fetch failed. Running offline mock.", e);
    }
  }
  
  if (!data) {
    // Local offline mock data
    if (modelType === 'random_forest') {
      data = {
        modelName: 'Random Forest Regressor (Demand Forecasting)',
        metrics: {
          'R2_Score': '0.942',
          'MAE': '4.25 units',
          'MSE': '28.14',
          'Validation_Split': '80/20'
        },
        predictions: [
          {product: 'Whole Wheat Bread', actual: 120, predicted: 122, error: '+1.6%'},
          {product: 'Salted Butter', actual: 85, predicted: 83, error: '-2.3%'},
          {product: 'Organic Coffee Beans', actual: 95, predicted: 99, error: '+4.2%'},
          {product: 'Chocolate Cookies', actual: 110, predicted: 107, error: '-2.7%'}
        ],
        importance: [
          {feature: 'Historical Sales (T-1)', score: 0.45},
          {feature: 'Product Unit Price', score: 0.22},
          {feature: 'Store Location Traffic', score: 0.18},
          {feature: 'Seasonality Index (Q4)', score: 0.15}
        ]
      };
    } else if (modelType === 'xgboost') {
      data = {
        modelName: 'XGBoost Classifier (Churn Risk Prediction)',
        metrics: {
          'Accuracy': '92.1%',
          'Precision': '89.5%',
          'Recall': '91.2%',
          'ROC_AUC': '0.965'
        },
        predictions: [
          {customer: 'John Doe (Premium)', recency: '102 days', churnProb: '84%', riskClass: 'High Risk'},
          {customer: 'Jane Smith (Regular)', recency: '65 days', churnProb: '48%', riskClass: 'Medium Risk'},
          {customer: 'Robert Johnson (Occasional)', recency: '122 days', churnProb: '92%', riskClass: 'High Risk'},
          {customer: 'Emily Davis (Premium)', recency: '12 days', churnProb: '4%', riskClass: 'Low Risk'}
        ],
        importance: [
          {feature: 'Days Since Last Checkout', score: 0.58},
          {feature: 'Lifetime Purchase Frequency', score: 0.21},
          {feature: 'Total Expenditure Volume', score: 0.12},
          {feature: 'Average Basket Size', score: 0.09}
        ]
      };
    } else { // collaborative_filtering
      data = {
        modelName: 'Collaborative Filtering (Next-Best-Product Recommendations)',
        metrics: {
          'Precision_at_K': '78.4%',
          'Recall_at_K': '74.2%',
          'Mean_Average_Precision': '0.812',
          'Users_Evaluated': '150'
        },
        predictions: [
          {customer: 'Customer 105', affinityProduct: 'Laptop', recProduct: 'USB-C Charger', score: '0.92'},
          {customer: 'Customer 112', affinityProduct: 'Smartphone', recProduct: 'Bluetooth Earphones', score: '0.88'},
          {customer: 'Customer 120', affinityProduct: 'Hydrating Shampoo', recProduct: 'Nourishing Conditioner', score: '0.94'},
          {customer: 'Customer 102', affinityProduct: 'Whole Wheat Bread', recProduct: 'Salted Butter', score: '0.85'}
        ],
        importance: [
          {feature: 'User Purchase History Similarity', score: 0.52},
          {feature: 'Frequently Bought Together Lift', score: 0.28},
          {feature: 'Category Affinity Matrix Rank', score: 0.20}
        ]
      };
    }
  }
  
  // Format predictions table
  let tableHtml = '';
  if (modelType === 'random_forest') {
    tableHtml = `
      <table class="custom-table" style="font-size:12px;">
        <thead>
          <tr>
            <th>Product Name</th>
            <th>Actual Qty</th>
            <th>Predicted Qty</th>
            <th>Variance</th>
          </tr>
        </thead>
        <tbody>
          ${data.predictions.map(p => `
            <tr>
              <td><strong>${p.product}</strong></td>
              <td>${p.actual} units</td>
              <td>${p.predicted} units</td>
              <td><span class="badge" style="background:rgba(16, 185, 129, 0.12); color:var(--neon-green);">${p.error}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  } else if (modelType === 'xgboost') {
    tableHtml = `
      <table class="custom-table" style="font-size:12px;">
        <thead>
          <tr>
            <th>Customer Profile</th>
            <th>Recency</th>
            <th>Churn Prob</th>
            <th>Risk Classification</th>
          </tr>
        </thead>
        <tbody>
          ${data.predictions.map(p => `
            <tr>
              <td><strong>${p.customer}</strong></td>
              <td>${p.recency}</td>
              <td style="color:var(--neon-cyan); font-weight:bold;">${p.churnProb}</td>
              <td><span class="churn-badge ${p.riskClass === 'High Risk' ? 'churn-high' : p.riskClass === 'Medium Risk' ? 'churn-med' : 'churn-low'}">${p.riskClass}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  } else {
    tableHtml = `
      <table class="custom-table" style="font-size:12px;">
        <thead>
          <tr>
            <th>Target Shopper</th>
            <th>Base Purchased Item</th>
            <th>Next Recommended Item</th>
            <th>Similarity Score</th>
          </tr>
        </thead>
        <tbody>
          ${data.predictions.map(p => `
            <tr>
              <td><strong>${p.customer}</strong></td>
              <td><span class="badge badge-ant">${p.affinityProduct}</span></td>
              <td><span class="badge badge-con">${p.recProduct}</span></td>
              <td style="color:var(--neon-purple); font-weight:bold;">${p.score}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }
  
  // Render details panel
  panel.innerHTML = `
    <h4 style="margin-bottom:12px; color:var(--neon-cyan);"><i class="fa-solid fa-square-poll-vertical"></i> ${data.modelName}</h4>
    
    <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:12px; margin-bottom:20px;">
      ${Object.entries(data.metrics).map(([key, val]) => `
        <div style="background:rgba(30, 41, 59, 0.4); padding:10px; border-radius:6px; border:1px solid var(--border-color); text-align:center;">
          <div style="font-size:16px; font-weight:800; color:var(--text-main);">${val}</div>
          <div style="font-size:9.5px; color:var(--text-muted); text-transform:uppercase; margin-top:4px;">${key.replace('_', ' ')}</div>
        </div>
      `).join('')}
    </div>
    
    <div style="display:grid; grid-template-columns:1.5fr 1fr; gap:20px;">
      <div>
        <h5 style="margin-bottom:10px; font-size:12px; color:var(--text-muted);">SIMULATED OUT-OF-SAMPLE TEST EVALUATIONS</h5>
        <div class="table-wrapper">${tableHtml}</div>
      </div>
      <div>
        <h5 style="margin-bottom:10px; font-size:12px; color:var(--text-muted);">FEATURE IMPORTANCE / COEFFICIENTS</h5>
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${data.importance.map(imp => `
            <div>
              <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:4px;">
                <span>${imp.feature}</span>
                <span style="font-weight:bold; color:var(--neon-cyan);">${Math.round(imp.score * 100)}%</span>
              </div>
              <div style="height:6px; background:#1f2937; border-radius:3px; overflow:hidden;">
                <div style="height:100%; width:${imp.score * 100}%; background:var(--gradient-primary); border-radius:3px;"></div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}
