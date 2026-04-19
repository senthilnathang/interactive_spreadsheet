const fs = require('fs');
const path = require('path');

const testDataDir = path.join(__dirname, 'test-data');

// Generate sample data
const generateSampleData = () => {
  const rows = [];
  const firstNames = ['John', 'Jane', 'Mike', 'Sarah', 'David', 'Emily', 'Chris', 'Lisa', 'Tom', 'Anna'];
  const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez'];
  const departments = ['Engineering', 'Sales', 'Marketing', 'HR', 'Finance', 'Operations'];
  const statuses = ['Active', 'Active', 'Active', 'Inactive', 'On Leave'];
  const cities = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego'];

  for (let i = 1; i <= 500; i++) {
    const age = Math.floor(Math.random() * 40) + 22;
    const salary = Math.floor(Math.random() * 80000) + 40000;
    const experience = Math.floor(Math.random() * age);
    const performance = Math.random() * 5 + 1;
    const satisfaction = Math.random() * 5 + 1;
    const daysWorked = Math.floor(Math.random() * 365);
    
    const startDate = new Date();
    startDate.setFullYear(startDate.getFullYear() - Math.floor(Math.random() * 10));
    
    const birthDate = new Date();
    birthDate.setFullYear(birthDate.getFullYear() - age);
    
    rows.push({
      ID: i,
      FirstName: firstNames[Math.floor(Math.random() * firstNames.length)],
      LastName: lastNames[Math.floor(Math.random() * lastNames.length)],
      Age: age,
      Salary: salary,
      Experience: experience,
      Department: departments[Math.floor(Math.random() * departments.length)],
      City: cities[Math.floor(Math.random() * cities.length)],
      Status: statuses[Math.floor(Math.random() * statuses.length)],
      PerformanceScore: parseFloat(performance.toFixed(2)),
      SatisfactionScore: parseFloat(satisfaction.toFixed(2)),
      DaysWorked: daysWorked,
      StartDate: startDate.toISOString().split('T')[0],
      BirthDate: birthDate.toISOString().split('T')[0],
      Email: `user${i}@company.com`,
      Phone: `+1-555-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`,
      ProjectsCompleted: Math.floor(Math.random() * 20),
      Absences: Math.floor(Math.random() * 10),
      Bonus: Math.floor(Math.random() * 10000),
    });
  }
  
  return rows;
};

const generateSalesData = () => {
  const rows = [];
  const products = ['Laptop', 'Desktop', 'Tablet', 'Phone', 'Monitor', 'Keyboard', 'Mouse', 'Headphones', 'Speaker', 'Camera'];
  const categories = ['Electronics', 'Accessories', 'Peripherals', 'Audio', 'Imaging'];
  const regions = ['North', 'South', 'East', 'West', 'Central'];
  const channels = ['Online', 'Retail', 'Wholesale', 'Direct'];
  
  for (let i = 1; i <= 300; i++) {
    const quantity = Math.floor(Math.random() * 100) + 1;
    const unitPrice = Math.random() * 1000 + 10;
    const discount = Math.random() * 0.3;
    const revenue = quantity * unitPrice * (1 - discount);
    const cost = revenue * (0.4 + Math.random() * 0.3);
    const profit = revenue - cost;
    
    const saleDate = new Date();
    saleDate.setDate(saleDate.getDate() - Math.floor(Math.random() * 365));
    
    rows.push({
      TransactionID: `TXN-${String(i).padStart(6, '0')}`,
      Date: saleDate.toISOString().split('T')[0],
      Product: products[Math.floor(Math.random() * products.length)],
      Category: categories[Math.floor(Math.random() * categories.length)],
      Region: regions[Math.floor(Math.random() * regions.length)],
      Channel: channels[Math.floor(Math.random() * channels.length)],
      Quantity: quantity,
      UnitPrice: parseFloat(unitPrice.toFixed(2)),
      Discount: parseFloat((discount * 100).toFixed(1)),
      Revenue: parseFloat(revenue.toFixed(2)),
      Cost: parseFloat(cost.toFixed(2)),
      Profit: parseFloat(profit.toFixed(2)),
      CustomerRating: parseFloat((Math.random() * 2 + 3).toFixed(1)),
      Returned: Math.random() > 0.9 ? 'Yes' : 'No',
    });
  }
  
  return rows;
};

const generateWeatherData = () => {
  const rows = [];
  const cities = ['New York', 'London', 'Tokyo', 'Sydney', 'Paris', 'Berlin', 'Toronto', 'Mumbai', 'Dubai', 'Singapore'];
  
  for (let i = 0; i < 365; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const month = date.getMonth();
    
    for (const city of cities) {
      let baseTemp;
      if (city === 'London' || city === 'Paris' || city === 'Berlin') {
        baseTemp = month < 5 || month > 9 ? 10 : 18;
      } else if (city === 'Mumbai' || city === 'Dubai' || city === 'Singapore') {
        baseTemp = month >= 3 && month <= 9 ? 32 : 26;
      } else {
        baseTemp = month < 5 || month > 9 ? 15 : 25;
      }
      
      const temp = baseTemp + (Math.random() - 0.5) * 15;
      const humidity = Math.random() * 60 + 30;
      const windSpeed = Math.random() * 30;
      const precipitation = Math.random() > 0.7 ? Math.random() * 50 : 0;
      const uvIndex = Math.max(0, Math.min(11, (12 - Math.abs(month - 6)) + Math.random() * 3));
      
      rows.push({
        Date: date.toISOString().split('T')[0],
        City: city,
        Temperature: parseFloat(temp.toFixed(1)),
        Humidity: parseFloat(humidity.toFixed(1)),
        WindSpeed: parseFloat(windSpeed.toFixed(1)),
        Precipitation: parseFloat(precipitation.toFixed(1)),
        UVIndex: parseFloat(uvIndex.toFixed(1)),
        Condition: precipitation > 20 ? 'Rainy' : (temp > 30 ? 'Hot' : (temp < 5 ? 'Cold' : 'Clear')),
        AirQuality: Math.floor(Math.random() * 150) + 10,
        Visibility: parseFloat((10 + Math.random() * 10).toFixed(1)),
      });
    }
  }
  
  return rows;
};

const generateInventoryData = () => {
  const rows = [];
  const products = ['Widget A', 'Widget B', 'Gadget X', 'Gadget Y', 'Tool Alpha', 'Tool Beta', 'Part 1', 'Part 2', 'Material A', 'Material B'];
  const warehouses = ['WH-001', 'WH-002', 'WH-003', 'WH-004', 'WH-005'];
  const suppliers = ['Supplier Corp', 'Global Parts', 'Prime Materials', 'Quick Supply', 'Value Source'];
  
  for (let i = 0; i < 200; i++) {
    const quantity = Math.floor(Math.random() * 500);
    const reorderPoint = Math.floor(Math.random() * 100) + 50;
    const unitCost = Math.random() * 100 + 5;
    
    rows.push({
      SKU: `SKU-${String(i + 1).padStart(5, '0')}`,
      ProductName: products[Math.floor(Math.random() * products.length)],
      Category: products[Math.floor(Math.random() * products.length)].split(' ')[0],
      Warehouse: warehouses[Math.floor(Math.random() * warehouses.length)],
      Supplier: suppliers[Math.floor(Math.random() * suppliers.length)],
      Quantity: quantity,
      ReorderPoint: reorderPoint,
      UnitCost: parseFloat(unitCost.toFixed(2)),
      TotalValue: parseFloat((quantity * unitCost).toFixed(2)),
      StockStatus: quantity === 0 ? 'Out of Stock' : quantity < reorderPoint ? 'Low Stock' : 'In Stock',
      LastRestocked: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    });
  }
  
  return rows;
};

const generateCSV = (data, filename) => {
  if (data.length === 0) return;
  
  const headers = Object.keys(data[0]);
  const csvRows = [headers.join(',')];
  
  for (const row of data) {
    const values = headers.map(header => {
      const value = row[header];
      if (value === null || value === undefined) return '';
      if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return String(value);
    });
    csvRows.push(values.join(','));
  }
  
  fs.writeFileSync(path.join(testDataDir, filename), csvRows.join('\n'));
  console.log(`Created: ${filename}`);
};

console.log('Generating test data files...\n');

// Ensure directory exists
if (!fs.existsSync(testDataDir)) {
  fs.mkdirSync(testDataDir, { recursive: true });
}

// Generate CSV files
generateCSV(generateSampleData(), 'employee_data.csv');
generateCSV(generateSalesData(), 'sales_data.csv');
generateCSV(generateWeatherData(), 'weather_data.csv');
generateCSV(generateInventoryData(), 'inventory_data.csv');

console.log('\nTest data files created successfully!');
console.log(`Location: ${testDataDir}`);
