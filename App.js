import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';

const questions = [
  "Find the highest closing price of 20MICRONS in January 2013.",
  "List all days where the closing price was higher than the opening price.",
  "Calculate the average daily volume in January 2013.",
  "Find the first and last closing price of January 2013.",
  "Get all records where daily change percentage was positive.",
  "Find the day with the largest daily price range (High - Low).",
  "Calculate the average 'Change Pct' for each week.",
  "Compute the cumulative average closing price over time.",
  "Find the top 3 days by trading volume in January 2013.",
  "Determine how many up-days and down-days occurred.",
  "Compute the 5-day moving average of closing prices.",
  "Find all days where the closing price was above the 5-day moving average.",
  "Calculate the daily volatility and find the 5 most volatile days.",
  "Compute the correlation between daily volume and change percentage.",
  "Find the maximum drawdown.",
  "Find streaks of consecutive up-days.",
  "Rank all days by volume and find the 10th highest-volume day.",
  "Compare average volume on up-days vs down-days.",
  "Compute the percentage of days where closing price was within 1% of the day's high.",
  "Identify potential breakout days."
];

const sql_codes = [
  "SELECT MAX(close) FROM stocks WHERE stock = '20MICRONS' AND date LIKE '2013-01-%'",
  "SELECT date, stock, close, open FROM stocks WHERE stock = '20MICRONS' AND close > open ORDER BY date",
  "SELECT AVG(volume) FROM stocks WHERE stock = '20MICRONS' AND date LIKE '2013-01-%'",
  "SELECT close FROM stocks WHERE stock = '20MICRONS' AND date LIKE '2013-01-%' ORDER BY date LIMIT 1; SELECT close FROM stocks WHERE stock = '20MICRONS' AND date LIKE '2013-01-%' ORDER BY date DESC LIMIT 1",
  "SELECT COUNT(*) FROM stocks WHERE stock = '20MICRONS' AND change_pct > 0",
  "SELECT date, (high - low) as range FROM stocks WHERE stock = '20MICRONS' ORDER BY range DESC LIMIT 1",
  "SELECT strftime('%Y-%W', date) as week, AVG(change_pct) FROM stocks WHERE stock = '20MICRONS' GROUP BY week ORDER BY week",
  "SELECT date, AVG(close) OVER (ORDER BY date ROWS UNBOUNDED PRECEDING) FROM stocks WHERE stock = '20MICRONS'",
  "SELECT date, volume FROM stocks WHERE stock = '20MICRONS' AND date LIKE '2013-01-%' ORDER BY volume DESC LIMIT 3",
  "SELECT 'Up-days' as type, COUNT(*) FROM stocks WHERE stock = '20MICRONS' AND close > open UNION ALL SELECT 'Down-days', COUNT(*) FROM stocks WHERE stock = '20MICRONS' AND close < open",
  "SELECT date, AVG(close) OVER (ORDER BY date ROWS 4 PRECEDING) FROM stocks WHERE stock = '20MICRONS'",
  "SELECT date, close, ma5 FROM (SELECT date, close, AVG(close) OVER (ORDER BY date ROWS 4 PRECEDING) as ma5 FROM stocks WHERE stock = '20MICRONS') WHERE close > ma5",
  "SELECT date, ((high - low) / open) as vol FROM stocks WHERE stock = '20MICRONS' ORDER BY vol DESC LIMIT 5",
  "SELECT CORR(volume, change_pct) FROM stocks WHERE stock = '20MICRONS'",
  "SELECT MAX(high - low) FROM stocks WHERE stock = '20MICRONS' AND date <= (SELECT date FROM stocks WHERE stock = '20MICRONS' ORDER BY close DESC LIMIT 1)",
  "SELECT MAX(streak) FROM (SELECT COUNT(*) as streak FROM (SELECT CASE WHEN close > LAG(close) OVER (ORDER BY date) THEN 1 ELSE 0 END as up FROM stocks WHERE stock = '20MICRONS') WHERE up = 1 GROUP BY up)",
  "SELECT date, volume FROM (SELECT date, volume, ROW_NUMBER() OVER (ORDER BY volume DESC) as rank FROM stocks WHERE stock = '20MICRONS') WHERE rank = 10",
  "SELECT 'Up' as type, AVG(volume) FROM stocks WHERE stock = '20MICRONS' AND close > open UNION ALL SELECT 'Down', AVG(volume) FROM stocks WHERE stock = '20MICRONS' AND close < open",
  "SELECT (COUNT(*) * 100.0 / (SELECT COUNT(*) FROM stocks WHERE stock = '20MICRONS')) FROM stocks WHERE stock = '20MICRONS' AND (high - close) / high <= 0.01",
  "SELECT COUNT(*) FROM stocks WHERE stock = '20MICRONS' AND close > LAG(high) OVER (ORDER BY date) AND change_pct > 2"
];

const answer_data = [
  "78.1",
  "704",
  "914224",
  "77.8 to 68.8",
  "955",
  {"date": "2013-02-07", "range": 14.65},
  [{"Week": "2013-00", "Avg Change Pct": -1.93}, {"Week": "2013-01", "Avg Change Pct": -0.48}, {"Week": "2013-02", "Avg Change Pct": 0.57}, {"Week": "2013-03", "Avg Change Pct": -2.08}, {"Week": "2013-04", "Avg Change Pct": 0.19}],
  "37.79",
  [{"Date": "2013-01-25", "Volume": 2921352}, {"Date": "2013-01-28", "Volume": 2661516}, {"Date": "2013-01-18", "Volume": 2354266}],
  [{"Type": "Up-days", "Count": 704}, {"Type": "Down-days", "Count": 1465}],
  "37.79",
  "943",
  [{"Date": "2020-03-12", "Volatility": 0.2769}, {"Date": "2020-03-13", "Volatility": 0.2699}, {"Date": "2015-10-14", "Volatility": 0.2239}, {"Date": "2020-04-15", "Volatility": 0.218}, {"Date": "2021-05-18", "Volatility": 0.2154}],
  "0.3138",
  "2.70",
  "7",
  {"date": "2013-01-28", "volume": 2661516},
  [{"Type": "Up", "Avg Volume": 196456}, {"Type": "Down", "Avg Volume": 104826}],
  "11.40%",
  "223"
];

export default function App() {
  const [currentPage, setCurrentPage] = useState(0);
  const [showSQL, setShowSQL] = useState(new Array(questions.length).fill(false));

  const handleNext = () => {
    if (currentPage < questions.length - 1) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handlePrev = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }
  };

  const toggleSQL = (index) => {
    const newShowSQL = [...showSQL];
    newShowSQL[index] = !newShowSQL[index];
    setShowSQL(newShowSQL);
  };

  const renderAnswer = (data, index) => {
    if (typeof data === 'string') {
      return <Text style={styles.answerText}>{data}</Text>;
    } else if (typeof data === 'object' && data.date) {
      return <Text style={styles.answerText}>Date: {data.date}, Range: {data.range}</Text>;
    } else if (Array.isArray(data)) {
      return (
        <ScrollView style={styles.tableContainer}>
          {data.map((item, i) => (
            <View key={i} style={styles.tableRow}>
              {Object.keys(item).map(key => (
                <Text key={key} style={styles.tableCell}>{key}: {item[key]}</Text>
              ))}
            </View>
          ))}
        </ScrollView>
      );
    }
    return <Text style={styles.answerText}>{JSON.stringify(data)}</Text>;
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.page} contentContainerStyle={styles.content}>
        <Text style={styles.question}>Q{currentPage + 1}: {questions[currentPage]}</Text>
        <Text style={styles.answerLabel}>Answer:</Text>
        {renderAnswer(answer_data[currentPage], currentPage)}
        <TouchableOpacity onPress={() => toggleSQL(currentPage)} style={styles.sqlButton}>
          <Text style={styles.sqlButtonText}>{showSQL[currentPage] ? 'Hide SQL' : 'Show SQL'}</Text>
        </TouchableOpacity>
        {showSQL[currentPage] && (
          <Text style={styles.sqlCode}>{sql_codes[currentPage]}</Text>
        )}
      </ScrollView>
      <TouchableOpacity style={styles.prevButton} onPress={handlePrev}>
        <Text style={styles.prevButtonText}>Prev</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
        <Text style={styles.nextButtonText}>Next</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5', // Pale gray background
  },
  page: {
    flex: 1,
    padding: 20,
    backgroundColor: '#ffffff', // White page background
    margin: 10,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    justifyContent: 'center',
  },
  question: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#333',
  },
  answerLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#555',
  },
  answerText: {
    fontSize: 16,
    marginBottom: 20,
    textAlign: 'center',
    color: '#666',
  },
  tableContainer: {
    maxHeight: 200,
    marginBottom: 20,
    width: '100%',
    backgroundColor: '#f9f9f9',
    borderRadius: 5,
    padding: 10,
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  tableCell: {
    fontSize: 14,
    color: '#666',
  },
  sqlButton: {
    backgroundColor: '#87ceeb', // Pale blue
    padding: 10,
    borderRadius: 5,
    marginBottom: 10,
    alignSelf: 'center',
  },
  sqlButtonText: {
    color: '#fff',
    fontSize: 16,
  },
  sqlCode: {
    fontSize: 14,
    fontFamily: 'monospace',
    backgroundColor: '#e0f7fa', // Very pale cyan
    padding: 10,
    borderRadius: 5,
    width: '100%',
    textAlign: 'center',
  },
  prevButton: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    backgroundColor: '#ffb6c1', // Pale red/pink
    padding: 15,
    borderRadius: 50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  prevButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  nextButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: '#98fb98', // Pale green
    padding: 15,
    borderRadius: 50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  nextButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
