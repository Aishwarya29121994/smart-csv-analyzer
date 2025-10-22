import React, { useState, useEffect, useRef } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, ScatterChart, Scatter, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Area, AreaChart } from 'recharts';
import { Upload, FileText, TrendingUp, MessageSquare, Send, Download, Filter, Search, X, Moon, Sun, Maximize2, Minimize2, ChevronDown, ChevronUp, RefreshCw, Trash2, Settings, Sparkles, BarChart3, AlertCircle, CheckCircle, Info } from 'lucide-react';
import Papa from 'papaparse';
import _ from 'lodash';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

const SAMPLE_DATASETS = [
  { name: 'Sales Data', url: 'data:text/csv;base64,RGF0ZSxQcm9kdWN0LENhdGVnb3J5LFNhbGVzLFVuaXRzCjIwMjQtMDEtMDEsTGFwdG9wLEVsZWN0cm9uaWNzLDEyMDAsMwoyMDI0LTAxLTAyLFBob25lLEVsZWN0cm9uaWNzLDgwMCw1CjIwMjQtMDEtMDMsRGVzayxGdXJuaXR1cmUsNDUwLDIKMjAyNC0wMS0wNCxDaGFpcixGdXJuaXR1cmUsMTUwLDQKMjAyNC0wMS0wNSxUYWJsZXQsRWxlY3Ryb25pY3MsNjAwLDMKMjAyNC0wMS0wNixNb25pdG9yLEVsZWN0cm9uaWNzLDM1MCwyCjIwMjQtMDEtMDcsU29mYSxGdXJuaXR1cmUsOTAwLDEKMjAyNC0wMS0wOCxLZXlib2FyZCxFbGVjdHJvbmljcyw4MCw2CjIwMjQtMDEtMDksTW91c2UsRWxlY3Ryb25pY3MsNDAsOAoyMDI0LTAxLTEwLExhbXAsRnVybml0dXJlLDEyMCwz' }
];

export default function SmartCSVAnalyzer() {
  const [csvData, setCsvData] = useState(null);
  const [originalData, setOriginalData] = useState(null);
  const [headers, setHeaders] = useState([]);
  const [preview, setPreview] = useState([]);
  const [insights, setInsights] = useState(null);
  const [visualizations, setVisualizations] = useState([]);
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [fileName, setFileName] = useState('');
  
  // Filtering & Sorting
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [filterColumn, setFilterColumn] = useState('');
  const [filterValue, setFilterValue] = useState('');
  
  // UI State
  const [collapsedSections, setCollapsedSections] = useState({});
  const [expandedChart, setExpandedChart] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [visibleCharts, setVisibleCharts] = useState({});
  const [progress, setProgress] = useState(0);
  const [recommendations, setRecommendations] = useState([]);
  const [suggestedQuestions, setSuggestedQuestions] = useState([]);
  
  const chartRef = useRef(null);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    processFile(file);
  };

  const loadSampleData = async (dataset) => {
    setProgress(10);
    const response = await fetch(dataset.url);
    const blob = await response.blob();
    const file = new File([blob], dataset.name + '.csv', { type: 'text/csv' });
    processFile(file);
  };

  const processFile = async (file) => {
    setIsAnalyzing(true);
    setFileName(file.name);
    setCsvData(null);
    setInsights(null);
    setVisualizations([]);
    setChatHistory([]);
    setRecommendations([]);
    setProgress(20);

    try {
      const text = await file.text();
      setProgress(40);
      
      Papa.parse(text, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: (results) => {
          setProgress(60);
          const data = results.data;
          const cols = Object.keys(data[0] || {}).map(h => h.trim());
          
          setOriginalData(data);
          setCsvData(data);
          setHeaders(cols);
          setPreview(data.slice(0, 5));
          setProgress(80);
          
          const analyzedInsights = analyzeData(data, cols);
          setInsights(analyzedInsights);
          
          const vizs = generateVisualizations(data, cols, analyzedInsights);
          setVisualizations(vizs);
          
          const initialVisible = {};
          vizs.forEach((v, i) => initialVisible[i] = true);
          setVisibleCharts(initialVisible);
          
          const recs = generateRecommendations(data, cols, analyzedInsights);
          setRecommendations(recs);
          
          const questions = generateSuggestedQuestions(cols, analyzedInsights);
          setSuggestedQuestions(questions);
          
          setProgress(100);
          setTimeout(() => {
            setIsAnalyzing(false);
            setProgress(0);
          }, 500);
        },
        error: () => {
          setIsAnalyzing(false);
          setProgress(0);
        }
      });
    } catch (error) {
      setIsAnalyzing(false);
      setProgress(0);
    }
  };

  const analyzeData = (data, cols) => {
    const insights = {
      rowCount: data.length,
      columnCount: cols.length,
      columns: {},
      missingValues: {},
      duplicates: 0,
      correlations: {},
      outliers: {},
      qualityScore: 100
    };

    // Check for duplicates
    const uniqueRows = new Set(data.map(row => JSON.stringify(row)));
    insights.duplicates = data.length - uniqueRows.size;
    if (insights.duplicates > 0) insights.qualityScore -= 10;

    cols.forEach(col => {
      const values = data.map(row => row[col]).filter(v => v !== null && v !== undefined && v !== '');
      const nonNullCount = values.length;
      const missingCount = data.length - nonNullCount;
      
      insights.missingValues[col] = missingCount;
      if (missingCount > data.length * 0.1) insights.qualityScore -= 5;

      const numericValues = values.filter(v => typeof v === 'number' && !isNaN(v));
      
      if (numericValues.length > values.length * 0.5) {
        const sorted = [...numericValues].sort((a, b) => a - b);
        const mean = _.mean(numericValues);
        const stdDev = Math.sqrt(_.mean(numericValues.map(x => Math.pow(x - mean, 2))));
        const q1 = sorted[Math.floor(sorted.length * 0.25)];
        const q3 = sorted[Math.floor(sorted.length * 0.75)];
        const iqr = q3 - q1;
        
        const outlierValues = numericValues.filter(v => v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr);
        insights.outliers[col] = outlierValues.length;
        
        insights.columns[col] = {
          type: 'numeric',
          min: Math.min(...numericValues),
          max: Math.max(...numericValues),
          avg: mean,
          median: sorted[Math.floor(sorted.length / 2)],
          stdDev: stdDev,
          sum: numericValues.reduce((a, b) => a + b, 0),
          q1, q3
        };
      } else {
        const frequency = {};
        values.forEach(v => {
          const key = String(v);
          frequency[key] = (frequency[key] || 0) + 1;
        });
        
        const sorted = Object.entries(frequency)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10);
        
        insights.columns[col] = {
          type: 'categorical',
          uniqueCount: Object.keys(frequency).length,
          topValues: sorted,
          mode: sorted[0]?.[0]
        };
      }
    });

    // Calculate correlations between numeric columns
    const numericCols = cols.filter(c => insights.columns[c]?.type === 'numeric');
    if (numericCols.length >= 2) {
      for (let i = 0; i < numericCols.length; i++) {
        for (let j = i + 1; j < numericCols.length; j++) {
          const col1 = numericCols[i];
          const col2 = numericCols[j];
          const pairs = data.map(row => [row[col1], row[col2]])
            .filter(([a, b]) => typeof a === 'number' && typeof b === 'number');
          
          if (pairs.length > 0) {
            const correlation = calculateCorrelation(pairs.map(p => p[0]), pairs.map(p => p[1]));
            insights.correlations[`${col1}-${col2}`] = correlation;
          }
        }
      }
    }

    return insights;
  };

  const calculateCorrelation = (x, y) => {
    const n = x.length;
    const meanX = _.mean(x);
    const meanY = _.mean(y);
    
    const numerator = _.sum(x.map((xi, i) => (xi - meanX) * (y[i] - meanY)));
    const denominator = Math.sqrt(
      _.sum(x.map(xi => Math.pow(xi - meanX, 2))) * 
      _.sum(y.map(yi => Math.pow(yi - meanY, 2)))
    );
    
    return denominator === 0 ? 0 : numerator / denominator;
  };

  const generateRecommendations = (data, cols, insights) => {
    const recs = [];
    
    // Missing values recommendation
    const missingCols = Object.entries(insights.missingValues).filter(([_, count]) => count > 0);
    if (missingCols.length > 0) {
      recs.push({
        type: 'warning',
        title: 'Missing Data Detected',
        message: `${missingCols.length} column(s) have missing values. Consider filling or removing them.`
      });
    }
    
    // Duplicate recommendation
    if (insights.duplicates > 0) {
      recs.push({
        type: 'warning',
        title: 'Duplicate Rows Found',
        message: `Found ${insights.duplicates} duplicate row(s). You may want to remove them.`
      });
    }
    
    // Strong correlation recommendation
    Object.entries(insights.correlations).forEach(([pair, corr]) => {
      if (Math.abs(corr) > 0.7) {
        const [col1, col2] = pair.split('-');
        recs.push({
          type: 'info',
          title: 'Strong Correlation',
          message: `${col1} and ${col2} are ${corr > 0 ? 'positively' : 'negatively'} correlated (${(corr * 100).toFixed(0)}%).`
        });
      }
    });
    
    // Outliers recommendation
    Object.entries(insights.outliers).forEach(([col, count]) => {
      if (count > 0) {
        recs.push({
          type: 'info',
          title: 'Outliers Detected',
          message: `${col} has ${count} outlier(s) that may need investigation.`
        });
      }
    });
    
    // Quality score
    if (insights.qualityScore >= 90) {
      recs.push({
        type: 'success',
        title: 'High Quality Data',
        message: `Your dataset has a quality score of ${insights.qualityScore}/100. Great work!`
      });
    } else if (insights.qualityScore < 70) {
      recs.push({
        type: 'warning',
        title: 'Data Quality Issues',
        message: `Quality score: ${insights.qualityScore}/100. Consider data cleaning.`
      });
    }
    
    return recs.slice(0, 5);
  };

  const generateSuggestedQuestions = (cols, insights) => {
    const questions = [];
    
    const numericCols = cols.filter(c => insights.columns[c]?.type === 'numeric');
    const categoricalCols = cols.filter(c => insights.columns[c]?.type === 'categorical');
    
    if (numericCols.length > 0) {
      questions.push(`What's the average ${numericCols[0]}?`);
      questions.push(`Show me the distribution of ${numericCols[0]}`);
    }
    
    if (categoricalCols.length > 0) {
      questions.push(`What are the top ${categoricalCols[0]} values?`);
    }
    
    if (numericCols.length >= 2) {
      questions.push(`Compare ${numericCols[0]} vs ${numericCols[1]}`);
      questions.push(`Is there a correlation between ${numericCols[0]} and ${numericCols[1]}?`);
    }
    
    questions.push('Show me missing values');
    questions.push('What are the data quality issues?');
    
    return questions;
  };

  const generateVisualizations = (data, cols, insights) => {
    const vizs = [];
    const numericCols = cols.filter(c => insights.columns[c]?.type === 'numeric');
    const categoricalCols = cols.filter(c => insights.columns[c]?.type === 'categorical');

    // Bar chart for categorical
    if (categoricalCols.length > 0) {
      const col = categoricalCols[0];
      const topValues = insights.columns[col].topValues.slice(0, 10);
      
      vizs.push({
        type: 'bar',
        title: `Top ${col} Distribution`,
        data: topValues.map(([name, value]) => ({ name, value })),
        xKey: 'name',
        yKey: 'value'
      });
    }

    // Area chart for numeric trends
    if (numericCols.length > 0) {
      const col = numericCols[0];
      const lineData = data.slice(0, 50).map((row, idx) => ({
        index: idx + 1,
        value: row[col]
      })).filter(d => d.value !== null && !isNaN(d.value));

      if (lineData.length > 1) {
        vizs.push({
          type: 'area',
          title: `${col} Trend Over Time`,
          data: lineData,
          xKey: 'index',
          yKey: 'value'
        });
      }
    }

    // Pie chart
    if (categoricalCols.length > 0) {
      const col = categoricalCols[0];
      const topValues = insights.columns[col].topValues.slice(0, 6);
      
      vizs.push({
        type: 'pie',
        title: `${col} Breakdown`,
        data: topValues.map(([name, value]) => ({ name, value }))
      });
    }

    // Scatter plot for correlation
    if (numericCols.length >= 2) {
      const col1 = numericCols[0];
      const col2 = numericCols[1];
      
      const scatterData = data.slice(0, 100).map(row => ({
        x: row[col1],
        y: row[col2]
      })).filter(d => d.x !== null && d.y !== null && !isNaN(d.x) && !isNaN(d.y));
      
      if (scatterData.length > 5) {
        vizs.push({
          type: 'scatter',
          title: `${col1} vs ${col2} Correlation`,
          data: scatterData,
          xLabel: col1,
          yLabel: col2
        });
      }
    }

    // Multi-bar comparison
    if (numericCols.length >= 2 && categoricalCols.length > 0) {
      const catCol = categoricalCols[0];
      const topCats = insights.columns[catCol].topValues.slice(0, 5).map(([name]) => name);
      
      const groupedData = _(data)
        .filter(row => topCats.includes(String(row[catCol])))
        .groupBy(catCol)
        .map((rows, cat) => {
          const result = { name: cat };
          numericCols.slice(0, 2).forEach(col => {
            result[col] = _.meanBy(rows, col) || 0;
          });
          return result;
        })
        .value();
      
      if (groupedData.length > 0) {
        vizs.push({
          type: 'comparison',
          title: `${numericCols.slice(0, 2).join(' vs ')} by ${catCol}`,
          data: groupedData,
          keys: numericCols.slice(0, 2)
        });
      }
    }

    // Distribution histogram
    if (numericCols.length > 0) {
      const col = numericCols[0];
      const values = data.map(row => row[col]).filter(v => typeof v === 'number' && !isNaN(v));
      
      if (values.length > 10) {
        const min = Math.min(...values);
        const max = Math.max(...values);
        const binCount = 10;
        const binSize = (max - min) / binCount;
        
        const bins = Array(binCount).fill(0);
        values.forEach(v => {
          const binIndex = Math.min(Math.floor((v - min) / binSize), binCount - 1);
          bins[binIndex]++;
        });
        
        const histData = bins.map((count, i) => ({
          range: `${(min + i * binSize).toFixed(1)}-${(min + (i + 1) * binSize).toFixed(1)}`,
          count
        }));
        
        vizs.push({
          type: 'bar',
          title: `${col} Distribution (Histogram)`,
          data: histData,
          xKey: 'range',
          yKey: 'count'
        });
      }
    }

    return vizs;
  };

  const handleAskQuestion = () => {
    if (!question.trim() || !csvData) return;

    const userMessage = { role: 'user', content: question };
    const response = answerQuestion(question.toLowerCase(), csvData, headers, insights);
    const assistantMessage = { role: 'assistant', content: response.text, visualization: response.visualization };

    setChatHistory([...chatHistory, userMessage, assistantMessage]);
    setQuestion('');
  };

  const answerQuestion = (q, data, cols, insights) => {
    let text = '';
    let visualization = null;

    // Correlation questions
    if (q.includes('correlation') || q.includes('relationship')) {
      const numericCols = cols.filter(c => insights.columns[c]?.type === 'numeric');
      if (numericCols.length >= 2) {
        const correlations = Object.entries(insights.correlations)
          .map(([pair, corr]) => {
            const [col1, col2] = pair.split('-');
            return { pair: `${col1} & ${col2}`, corr, absCorr: Math.abs(corr) };
          })
          .sort((a, b) => b.absCorr - a.absCorr);
        
        if (correlations.length > 0) {
          text = 'Correlations found:\n' + correlations.slice(0, 3).map(c => 
            `• ${c.pair}: ${(c.corr * 100).toFixed(1)}% ${c.corr > 0 ? '(positive)' : '(negative)'}`
          ).join('\n');
          
          const [col1, col2] = correlations[0].pair.split(' & ');
          const scatterData = data.slice(0, 100).map(row => ({
            x: row[col1],
            y: row[col2]
          })).filter(d => d.x !== null && d.y !== null && !isNaN(d.x) && !isNaN(d.y));
          
          visualization = {
            type: 'scatter',
            title: `${col1} vs ${col2}`,
            data: scatterData,
            xLabel: col1,
            yLabel: col2
          };
        }
      } else {
        text = "I need at least 2 numeric columns to analyze correlations.";
      }
    }
    // Distribution questions
    else if (q.includes('distribution') || q.includes('histogram')) {
      const numericCols = cols.filter(c => insights.columns[c]?.type === 'numeric');
      if (numericCols.length > 0) {
        const matches = numericCols.filter(c => q.includes(c.toLowerCase()));
        const targetCol = matches.length > 0 ? matches[0] : numericCols[0];
        
        const colInfo = insights.columns[targetCol];
        text = `Distribution of ${targetCol}:\n• Mean: ${colInfo.avg.toFixed(2)}\n• Median: ${colInfo.median.toFixed(2)}\n• Std Dev: ${colInfo.stdDev.toFixed(2)}\n• Range: ${colInfo.min.toFixed(2)} to ${colInfo.max.toFixed(2)}`;
        
        const values = data.map(row => row[targetCol]).filter(v => typeof v === 'number' && !isNaN(v));
        const min = Math.min(...values);
        const max = Math.max(...values);
        const binCount = 12;
        const binSize = (max - min) / binCount;
        
        const bins = Array(binCount).fill(0);
        values.forEach(v => {
          const binIndex = Math.min(Math.floor((v - min) / binSize), binCount - 1);
          bins[binIndex]++;
        });
        
        visualization = {
          type: 'bar',
          title: `${targetCol} Distribution`,
          data: bins.map((count, i) => ({
            range: `${(min + i * binSize).toFixed(1)}`,
            count
          })),
          xKey: 'range',
          yKey: 'count'
        };
      }
    }
    // Quality/issues questions
    else if (q.includes('quality') || q.includes('issue') || q.includes('problem')) {
      const issues = [];
      if (insights.duplicates > 0) issues.push(`${insights.duplicates} duplicate rows`);
      
      const missingCols = Object.entries(insights.missingValues).filter(([_, c]) => c > 0);
      if (missingCols.length > 0) {
        issues.push(`Missing values in ${missingCols.length} column(s)`);
      }
      
      const outlierCols = Object.entries(insights.outliers).filter(([_, c]) => c > 0);
      if (outlierCols.length > 0) {
        issues.push(`Outliers in ${outlierCols.length} column(s)`);
      }
      
      text = issues.length > 0 
        ? `Data quality score: ${insights.qualityScore}/100\n\nIssues found:\n${issues.map(i => `• ${i}`).join('\n')}`
        : `Data quality score: ${insights.qualityScore}/100\n\nNo major issues detected! Your data looks clean.`;
    }
    // Total/sum questions
    else if (q.includes('total') || q.includes('sum')) {
      const numericCols = cols.filter(c => insights.columns[c]?.type === 'numeric');
      if (numericCols.length > 0) {
        const matches = numericCols.filter(c => q.includes(c.toLowerCase()));
        const targetCol = matches.length > 0 ? matches[0] : numericCols[0];
        const sum = insights.columns[targetCol].sum;
        text = `Total ${targetCol}: ${sum.toLocaleString(undefined, {maximumFractionDigits: 2})}`;
      }
    }
    // Average questions
    else if (q.includes('average') || q.includes('mean')) {
      const numericCols = cols.filter(c => insights.columns[c]?.type === 'numeric');
      if (numericCols.length > 0) {
        const matches = numericCols.filter(c => q.includes(c.toLowerCase()));
        const targetCol = matches.length > 0 ? matches[0] : numericCols[0];
        const avg = insights.columns[targetCol].avg;
        const median = insights.columns[targetCol].median;
        text = `${targetCol} statistics:\n• Average: ${avg.toFixed(2)}\n• Median: ${median.toFixed(2)}`;
      }
    }
    // Count questions
    else if (q.includes('how many') || q.includes('count')) {
      text = `Dataset contains:\n• ${insights.rowCount.toLocaleString()} rows\n• ${insights.columnCount} columns`;
    }
    // Top/most common questions
    else if (q.includes('top') || q.includes('most common') || q.includes('most frequent')) {
      const categoricalCols = cols.filter(c => insights.columns[c]?.type === 'categorical');
      if (categoricalCols.length > 0) {
        const matches = categoricalCols.filter(c => q.includes(c.toLowerCase()));
        const targetCol = matches.length > 0 ? matches[0] : categoricalCols[0];
        const topValues = insights.columns[targetCol].topValues.slice(0, 8);
        text = `Top ${targetCol} values:\n${topValues.map(([name, count]) => `• ${name}: ${count}`).join('\n')}`;
        
        visualization = {
          type: 'bar',
          title: `Top ${targetCol}`,
          data: topValues.map(([name, value]) => ({ name, value })),
          xKey: 'name',
          yKey: 'value'
        };
      }
    }
    // Missing values questions
    else if (q.includes('missing') || q.includes('null')) {
      const missingCols = Object.entries(insights.missingValues)
        .filter(([_, count]) => count > 0)
        .sort((a, b) => b[1] - a[1]);
      
      if (missingCols.length > 0) {
        text = `Missing values detected:\n${missingCols.map(([col, count]) => 
          `• ${col}: ${count} (${(count / insights.rowCount * 100).toFixed(1)}%)`
        ).join('\n')}`;
      } else {
        text = "Excellent! No missing values detected in your dataset.";
      }
    }
    // Compare questions
    else if (q.includes('compare') || q.includes('versus') || q.includes('vs')) {
      const numericCols = cols.filter(c => insights.columns[c]?.type === 'numeric');
      if (numericCols.length >= 2) {
        const col1 = numericCols[0];
        const col2 = numericCols[1];
        const avg1 = insights.columns[col1].avg;
        const avg2 = insights.columns[col2].avg;
        text = `Comparison:\n• ${col1}: avg ${avg1.toFixed(2)}, range ${insights.columns[col1].min.toFixed(2)}-${insights.columns[col1].max.toFixed(2)}\n• ${col2}: avg ${avg2.toFixed(2)}, range ${insights.columns[col2].min.toFixed(2)}-${insights.columns[col2].max.toFixed(2)}`;
        
        visualization = {
          type: 'comparison',
          title: `${col1} vs ${col2}`,
          data: data.slice(0, 20).map((row, idx) => ({
            name: `Row ${idx + 1}`,
            [col1]: row[col1],
            [col2]: row[col2]
          })).filter(d => d[col1] !== null && d[col2] !== null),
          keys: [col1, col2]
        };
      }
    }
    // Outlier questions
    else if (q.includes('outlier') || q.includes('anomal')) {
      const outlierCols = Object.entries(insights.outliers).filter(([_, count]) => count > 0);
      if (outlierCols.length > 0) {
        text = `Outliers detected:\n${outlierCols.map(([col, count]) => `• ${col}: ${count} outlier(s)`).join('\n')}`;
      } else {
        text = "No significant outliers detected in numeric columns.";
      }
    }
    // Default response
    else {
      text = `I can help you with:\n• Correlations & relationships\n• Distributions & histograms\n• Data quality analysis\n• Totals & averages\n• Top values & frequencies\n• Missing values\n• Comparisons\n• Outlier detection\n\nTry asking one of the suggested questions above!`;
    }

    return { text, visualization };
  };

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });

    const sorted = [...csvData].sort((a, b) => {
      if (a[key] === null || a[key] === undefined) return 1;
      if (b[key] === null || b[key] === undefined) return -1;
      
      if (typeof a[key] === 'number' && typeof b[key] === 'number') {
        return direction === 'asc' ? a[key] - b[key] : b[key] - a[key];
      }
      
      const aStr = String(a[key]).toLowerCase();
      const bStr = String(b[key]).toLowerCase();
      return direction === 'asc' 
        ? aStr.localeCompare(bStr)
        : bStr.localeCompare(aStr);
    });
    
    setCsvData(sorted);
    setPreview(sorted.slice(0, 5));
  };

  const handleFilter = () => {
    if (!filterColumn || !filterValue) return;
    
    const filtered = originalData.filter(row => {
      const value = String(row[filterColumn]).toLowerCase();
      return value.includes(filterValue.toLowerCase());
    });
    
    setCsvData(filtered);
    setPreview(filtered.slice(0, 5));
  };

  const handleSearch = () => {
    if (!searchTerm) {
      setCsvData(originalData);
      setPreview(originalData.slice(0, 5));
      return;
    }
    
    const filtered = originalData.filter(row => {
      return Object.values(row).some(val => 
        String(val).toLowerCase().includes(searchTerm.toLowerCase())
      );
    });
    
    setCsvData(filtered);
    setPreview(filtered.slice(0, 5));
  };

  const resetFilters = () => {
    setCsvData(originalData);
    setPreview(originalData.slice(0, 5));
    setSearchTerm('');
    setFilterColumn('');
    setFilterValue('');
    setSortConfig({ key: null, direction: 'asc' });
  };

  const handleCleanData = (action) => {
    let cleaned = [...csvData];
    
    if (action === 'removeDuplicates') {
      const seen = new Set();
      cleaned = cleaned.filter(row => {
        const key = JSON.stringify(row);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    } else if (action === 'removeMissing') {
      cleaned = cleaned.filter(row => {
        return Object.values(row).every(v => v !== null && v !== undefined && v !== '');
      });
    } else if (action === 'fillMissing') {
      headers.forEach(col => {
        const values = cleaned.map(r => r[col]).filter(v => v !== null && v !== undefined && v !== '');
        const numericValues = values.filter(v => typeof v === 'number');
        
        if (numericValues.length > values.length * 0.5) {
          const mean = _.mean(numericValues);
          cleaned.forEach(row => {
            if (row[col] === null || row[col] === undefined || row[col] === '') {
              row[col] = mean;
            }
          });
        } else {
          const mode = _.maxBy(Object.entries(_.countBy(values)), ([_, count]) => count)?.[0];
          cleaned.forEach(row => {
            if (row[col] === null || row[col] === undefined || row[col] === '') {
              row[col] = mode || '';
            }
          });
        }
      });
    }
    
    setOriginalData(cleaned);
    setCsvData(cleaned);
    setPreview(cleaned.slice(0, 5));
    
    const analyzedInsights = analyzeData(cleaned, headers);
    setInsights(analyzedInsights);
    
    const vizs = generateVisualizations(cleaned, headers, analyzedInsights);
    setVisualizations(vizs);
  };

  const exportToPDF = () => {
    const content = `
CSV Analysis Report
File: ${fileName}
Date: ${new Date().toLocaleDateString()}

DATASET OVERVIEW
- Rows: ${insights.rowCount}
- Columns: ${insights.columnCount}
- Quality Score: ${insights.qualityScore}/100

COLUMN ANALYSIS
${Object.entries(insights.columns).map(([col, info]) => 
  `${col} (${info.type}): ${info.type === 'numeric' 
    ? `Avg: ${info.avg.toFixed(2)}, Range: ${info.min.toFixed(2)}-${info.max.toFixed(2)}`
    : `${info.uniqueCount} unique values`}`
).join('\n')}

RECOMMENDATIONS
${recommendations.map(r => `- ${r.title}: ${r.message}`).join('\n')}
    `.trim();
    
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analysis-report-${Date.now()}.txt`;
    a.click();
  };

  const exportToCSV = () => {
    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `filtered-data-${Date.now()}.csv`;
    a.click();
  };

  const exportChart = (chartIndex) => {
    // This would require html2canvas or similar library
    // For now, we'll just show a message
    alert('Chart export functionality would use html2canvas to save as PNG');
  };

  const toggleSection = (section) => {
    setCollapsedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const toggleChartVisibility = (index) => {
    setVisibleCharts(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const renderVisualization = (viz, index) => {
    if (!viz || !viz.data || viz.data.length === 0) return null;

    const isExpanded = expandedChart === index;
    const height = isExpanded ? 500 : 300;

    const chart = (() => {
      switch (viz.type) {
        case 'bar':
          return (
            <ResponsiveContainer width="100%" height={height}>
              <BarChart data={viz.data}>
                <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#e5e7eb'} />
                <XAxis 
                  dataKey={viz.xKey} 
                  angle={-45} 
                  textAnchor="end" 
                  height={80}
                  stroke={darkMode ? '#9ca3af' : '#6b7280'}
                />
                <YAxis stroke={darkMode ? '#9ca3af' : '#6b7280'} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: darkMode ? '#1f2937' : '#ffffff',
                    border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`
                  }}
                />
                <Bar dataKey={viz.yKey} fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          );
        
        case 'line':
          return (
            <ResponsiveContainer width="100%" height={height}>
              <LineChart data={viz.data}>
                <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#e5e7eb'} />
                <XAxis dataKey={viz.xKey} stroke={darkMode ? '#9ca3af' : '#6b7280'} />
                <YAxis stroke={darkMode ? '#9ca3af' : '#6b7280'} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: darkMode ? '#1f2937' : '#ffffff',
                    border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`
                  }}
                />
                <Line type="monotone" dataKey={viz.yKey} stroke="#3b82f6" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          );
        
        case 'area':
          return (
            <ResponsiveContainer width="100%" height={height}>
              <AreaChart data={viz.data}>
                <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#e5e7eb'} />
                <XAxis dataKey={viz.xKey} stroke={darkMode ? '#9ca3af' : '#6b7280'} />
                <YAxis stroke={darkMode ? '#9ca3af' : '#6b7280'} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: darkMode ? '#1f2937' : '#ffffff',
                    border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`
                  }}
                />
                <Area type="monotone" dataKey={viz.yKey} stroke="#3b82f6" fill="#3b82f680" />
              </AreaChart>
            </ResponsiveContainer>
          );
        
        case 'pie':
          return (
            <ResponsiveContainer width="100%" height={height}>
              <PieChart>
                <Pie
                  data={viz.data}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={isExpanded ? 180 : 100}
                  label
                >
                  {viz.data.map((entry, i) => (
                    <Cell key={`cell-${i}`} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: darkMode ? '#1f2937' : '#ffffff',
                    border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          );
        
        case 'scatter':
          return (
            <ResponsiveContainer width="100%" height={height}>
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#e5e7eb'} />
                <XAxis 
                  type="number" 
                  dataKey="x" 
                  name={viz.xLabel}
                  stroke={darkMode ? '#9ca3af' : '#6b7280'}
                />
                <YAxis 
                  type="number" 
                  dataKey="y" 
                  name={viz.yLabel}
                  stroke={darkMode ? '#9ca3af' : '#6b7280'}
                />
                <Tooltip 
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={{ 
                    backgroundColor: darkMode ? '#1f2937' : '#ffffff',
                    border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`
                  }}
                />
                <Scatter data={viz.data} fill="#3b82f6" />
              </ScatterChart>
            </ResponsiveContainer>
          );
        
        case 'comparison':
          return (
            <ResponsiveContainer width="100%" height={height}>
              <BarChart data={viz.data}>
                <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#e5e7eb'} />
                <XAxis 
                  dataKey="name" 
                  angle={-45} 
                  textAnchor="end" 
                  height={80}
                  stroke={darkMode ? '#9ca3af' : '#6b7280'}
                />
                <YAxis stroke={darkMode ? '#9ca3af' : '#6b7280'} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: darkMode ? '#1f2937' : '#ffffff',
                    border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`
                  }}
                />
                <Legend />
                {viz.keys.map((key, idx) => (
                  <Bar key={key} dataKey={key} fill={COLORS[idx % COLORS.length]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          );
        
        default:
          return null;
      }
    })();

    return chart;
  };

  const bgClass = darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 to-indigo-100';
  const cardClass = darkMode ? 'bg-gray-800 text-gray-100' : 'bg-white text-gray-800';
  const borderClass = darkMode ? 'border-gray-700' : 'border-gray-200';
  const textClass = darkMode ? 'text-gray-300' : 'text-gray-600';

  return (
    <div className={`min-h-screen ${bgClass} p-4 md:p-6 transition-colors duration-300`}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="flex justify-between items-center mb-4">
            <div></div>
            <h1 className={`text-3xl md:text-4xl font-bold ${darkMode ? 'text-gray-100' : 'text-gray-800'}`}>
              Smart CSV Analyzer Pro
            </h1>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2 rounded-lg ${darkMode ? 'bg-gray-700 text-yellow-400' : 'bg-gray-200 text-gray-700'} hover:opacity-80 transition`}
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
          <p className={textClass}>AI-powered data analysis with advanced insights and visualizations</p>
        </div>

        {progress > 0 && (
          <div className={`mb-6 ${cardClass} rounded-lg p-4 shadow-lg`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Analyzing data...</span>
              <span className="text-sm font-medium">{progress}%</span>
            </div>
            <div className={`w-full h-2 ${darkMode ? 'bg-gray-700' : 'bg-gray-200'} rounded-full overflow-hidden`}>
              <div 
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
        )}

        {!csvData ? (
          <div className={`${cardClass} rounded-lg shadow-lg p-8 md:p-12 text-center`}>
            <Upload className="w-16 h-16 mx-auto mb-4 text-blue-500" />
            <h2 className="text-2xl font-semibold mb-4">Upload Your CSV File</h2>
            <p className={`${textClass} mb-6`}>Get instant insights, visualizations, and ask questions about your data</p>
            
            <div className="space-y-4">
              <label className="inline-block">
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <span className="bg-blue-600 text-white px-6 py-3 rounded-lg cursor-pointer hover:bg-blue-700 transition inline-block">
                  Choose CSV File
                </span>
              </label>
              
              <div className={`${textClass} text-sm`}>or try a sample dataset:</div>
              <div className="flex flex-wrap gap-2 justify-center">
                {SAMPLE_DATASETS.map((dataset, idx) => (
                  <button
                    key={idx}
                    onClick={() => loadSampleData(dataset)}
                    className={`px-4 py-2 rounded-lg ${darkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-200 hover:bg-gray-300'} transition text-sm`}
                  >
                    {dataset.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Quick Actions Bar */}
            <div className={`${cardClass} rounded-lg shadow-lg p-4`}>
              <div className="flex flex-wrap gap-2 justify-between items-center">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={exportToPDF}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
                  >
                    <Download className="w-4 h-4" />
                    Export Report
                  </button>
                  <button
                    onClick={exportToCSV}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm"
                  >
                    <Download className="w-4 h-4" />
                    Export CSV
                  </button>
                  <button
                    onClick={() => setShowSettings(!showSettings)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition text-sm ${darkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-200 hover:bg-gray-300'}`}
                  >
                    <Settings className="w-4 h-4" />
                    Clean Data
                  </button>
                </div>
                <label className="inline-block">
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <span className={`flex items-center gap-2 px-4 py-2 rounded-lg cursor-pointer transition text-sm ${darkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-200 hover:bg-gray-300'}`}>
                    <Upload className="w-4 h-4" />
                    New File
                  </span>
                </label>
              </div>
              
              {showSettings && (
                <div className="mt-4 pt-4 border-t border-gray-300 dark:border-gray-700">
                  <p className="text-sm font-semibold mb-2">Data Cleaning Options:</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleCleanData('removeDuplicates')}
                      className="px-3 py-1.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition text-sm"
                    >
                      Remove Duplicates
                    </button>
                    <button
                      onClick={() => handleCleanData('removeMissing')}
                      className="px-3 py-1.5 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition text-sm"
                    >
                      Remove Missing Rows
                    </button>
                    <button
                      onClick={() => handleCleanData('fillMissing')}
                      className="px-3 py-1.5 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition text-sm"
                    >
                      Fill Missing Values
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Recommendations */}
            {recommendations.length > 0 && (
              <div className={`${cardClass} rounded-lg shadow-lg p-6`}>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-6 h-6 text-yellow-500" />
                    <h2 className="text-2xl font-bold">AI Recommendations</h2>
                  </div>
                  <button
                    onClick={() => toggleSection('recommendations')}
                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                  >
                    {collapsedSections.recommendations ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
                  </button>
                </div>
                
                {!collapsedSections.recommendations && (
                  <div className="space-y-3">
                    {recommendations.map((rec, idx) => (
                      <div
                        key={idx}
                        className={`flex items-start gap-3 p-3 rounded-lg ${
                          rec.type === 'success' ? 'bg-green-50 dark:bg-green-900/20' :
                          rec.type === 'warning' ? 'bg-yellow-50 dark:bg-yellow-900/20' :
                          'bg-blue-50 dark:bg-blue-900/20'
                        }`}
                      >
                        {rec.type === 'success' && <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />}
                        {rec.type === 'warning' && <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />}
                        {rec.type === 'info' && <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />}
                        <div>
                          <p className="font-semibold text-sm">{rec.title}</p>
                          <p className="text-sm opacity-90">{rec.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Data Preview with Search & Filter */}
            <div className={`${cardClass} rounded-lg shadow-lg p-6`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <FileText className="w-6 h-6 text-blue-600" />
                  <h2 className="text-2xl font-bold">Data Preview</h2>
                  <span className={`text-sm ${textClass}`}>({csvData.length} rows)</span>
                </div>
                <button
                  onClick={() => toggleSection('preview')}
                  className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                >
                  {collapsedSections.preview ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
                </button>
              </div>
              
              {!collapsedSections.preview && (
                <>
                  {/* Search and Filter Controls */}
                  <div className="mb-4 space-y-3">
                    <div className="flex gap-2 flex-wrap">
                      <div className="flex-1 min-w-[200px]">
                        <div className="relative">
                          <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                          <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                            placeholder="Search across all columns..."
                            className={`w-full pl-10 pr-4 py-2 border ${borderClass} rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${darkMode ? 'bg-gray-700' : 'bg-white'}`}
                          />
                        </div>
                      </div>
                      <button
                        onClick={handleSearch}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                      >
                        Search
                      </button>
                    </div>
                    
                    <div className="flex gap-2 flex-wrap">
                      <select
                        value={filterColumn}
                        onChange={(e) => setFilterColumn(e.target.value)}
                        className={`px-3 py-2 border ${borderClass} rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${darkMode ? 'bg-gray-700' : 'bg-white'}`}
                      >
                        <option value="">Select column...</option>
                        {headers.map(h => (
                          <option key={h} value={h}>{h}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={filterValue}
                        onChange={(e) => setFilterValue(e.target.value)}
                        placeholder="Filter value..."
                        className={`flex-1 min-w-[150px] px-3 py-2 border ${borderClass} rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${darkMode ? 'bg-gray-700' : 'bg-white'}`}
                      />
                      <button
                        onClick={handleFilter}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center gap-2"
                      >
                        <Filter className="w-4 h-4" />
                        Filter
                      </button>
                      <button
                        onClick={resetFilters}
                        className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${darkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-200 hover:bg-gray-300'}`}
                      >
                        <RefreshCw className="w-4 h-4" />
                        Reset
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className={darkMode ? 'bg-gray-700' : 'bg-blue-50'}>
                          {headers.map(h => (
                            <th
                              key={h}
                              onClick={() => handleSort(h)}
                              className={`px-4 py-2 text-left font-semibold border-b-2 ${darkMode ? 'border-gray-600' : 'border-blue-200'} cursor-pointer hover:bg-opacity-80`}
                            >
                              <div className="flex items-center gap-1">
                                {h}
                                {sortConfig.key === h && (
                                  <span className="text-xs">
                                    {sortConfig.direction === 'asc' ? '↑' : '↓'}
                                  </span>
                                )}
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {preview.map((row, idx) => (
                          <tr key={idx} className={`hover:${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                            {headers.map(h => (
                              <td key={h} className={`px-4 py-2 border-b ${borderClass}`}>
                                {row[h] !== null && row[h] !== undefined ? String(row[h]) : '—'}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>

            {/* Insights Section */}
            {insights && (
              <div className={`${cardClass} rounded-lg shadow-lg p-6`}>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-6 h-6 text-green-600" />
                    <h2 className="text-2xl font-bold">Key Insights</h2>
                  </div>
                  <button
                    onClick={() => toggleSection('insights')}
                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                  >
                    {collapsedSections.insights ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
                  </button>
                </div>
                
                {!collapsedSections.insights && (
                  <>
                    <div className="grid md:grid-cols-3 gap-4 mb-6">
                      <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-blue-50'}`}>
                        <h3 className="text-sm font-semibold mb-1 opacity-75">Total Rows</h3>
                        <p className="text-2xl font-bold">{insights.rowCount.toLocaleString()}</p>
                      </div>
                      <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-green-50'}`}>
                        <h3 className="text-sm font-semibold mb-1 opacity-75">Total Columns</h3>
                        <p className="text-2xl font-bold">{insights.columnCount}</p>
                      </div>
                      <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-purple-50'}`}>
                        <h3 className="text-sm font-semibold mb-1 opacity-75">Quality Score</h3>
                        <p className="text-2xl font-bold">{insights.qualityScore}/100</p>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6 mb-6">
                      <div>
                        <h3 className="text-lg font-semibold mb-3">Missing Values</h3>
                        {Object.entries(insights.missingValues).filter(([_, count]) => count > 0).length > 0 ? (
                          <div className="space-y-2">
                            {Object.entries(insights.missingValues)
                              .filter(([_, count]) => count > 0)
                              .map(([col, count]) => (
                                <div key={col} className={`flex justify-between items-center p-2 rounded ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                                  <span className="text-sm">{col}</span>
                                  <span className="text-sm font-semibold text-orange-600">
                                    {count} ({(count / insights.rowCount * 100).toFixed(1)}%)
                                  </span>
                                </div>
                              ))}
                          </div>
                        ) : (
                          <p className="text-green-600 font-semibold">No missing values! ✓</p>
                        )}
                      </div>

                      <div>
                        <h3 className="text-lg font-semibold mb-3">Data Issues</h3>
                        <div className="space-y-2">
                          {insights.duplicates > 0 && (
                            <div className={`p-2 rounded ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                              <span className="text-sm">Duplicate Rows: </span>
                              <span className="text-sm font-semibold text-orange-600">{insights.duplicates}</span>
                            </div>
                          )}
                          {Object.entries(insights.outliers).filter(([_, count]) => count > 0).map(([col, count]) => (
                            <div key={col} className={`p-2 rounded ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                              <span className="text-sm">{col} Outliers: </span>
                              <span className="text-sm font-semibold text-blue-600">{count}</span>
                            </div>
                          ))}
                          {insights.duplicates === 0 && Object.entries(insights.outliers).filter(([_, count]) => count > 0).length === 0 && (
                            <p className="text-green-600 font-semibold">No major issues detected! ✓</p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-3">Column Analysis</h3>
                      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {Object.entries(insights.columns).map(([col, info]) => (
                          <div key={col} className={`${darkMode ? 'bg-gray-700' : 'bg-gray-50'} rounded-lg p-4`}>
                            <h4 className="font-semibold mb-2">{col}</h4>
                            <p className={`text-sm ${textClass} mb-1`}>
                              Type: <span className="font-medium">{info.type}</span>
                            </p>
                            {info.type === 'numeric' ? (
                              <>
                                <p className={`text-sm ${textClass}`}>Min: <span className="font-medium">{info.min.toFixed(2)}</span></p>
                                <p className={`text-sm ${textClass}`}>Max: <span className="font-medium">{info.max.toFixed(2)}</span></p>
                                <p className={`text-sm ${textClass}`}>Avg: <span className="font-medium">{info.avg.toFixed(2)}</span></p>
                                <p className={`text-sm ${textClass}`}>Median: <span className="font-medium">{info.median.toFixed(2)}</span></p>
                              </>
                            ) : (
                              <>
                                <p className={`text-sm ${textClass}`}>Unique: <span className="font-medium">{info.uniqueCount}</span></p>
                                <p className={`text-sm ${textClass}`}>Mode: <span className="font-medium">{info.mode || 'N/A'}</span></p>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Visualizations Section */}
            {visualizations.length > 0 && (
              <div className={`${cardClass} rounded-lg shadow-lg p-6`}>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-6 h-6 text-purple-600" />
                    <h2 className="text-2xl font-bold">Visualizations</h2>
                  </div>
                  <button
                    onClick={() => toggleSection('visualizations')}
                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                  >
                    {collapsedSections.visualizations ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
                  </button>
                </div>
                
                {!collapsedSections.visualizations && (
                  <div className="grid md:grid-cols-2 gap-6">
                    {visualizations.map((viz, idx) => (
                      visibleCharts[idx] && (
                        <div key={idx} className={`border ${borderClass} rounded-lg p-4`}>
                          <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-semibold">{viz.title}</h3>
                            <div className="flex gap-2">
                              <button
                                onClick={() => setExpandedChart(expandedChart === idx ? null : idx)}
                                className={`p-1.5 rounded hover:${darkMode ? 'bg-gray-700' : 'bg-gray-200'}`}
                                title={expandedChart === idx ? "Minimize" : "Maximize"}
                              >
                                {expandedChart === idx ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                              </button>
                              <button
                                onClick={() => toggleChartVisibility(idx)}
                                className={`p-1.5 rounded hover:${darkMode ? 'bg-gray-700' : 'bg-gray-200'}`}
                                title="Hide chart"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          {renderVisualization(viz, idx)}
                        </div>
                      )
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Chat Section */}
            <div className={`${cardClass} rounded-lg shadow-lg p-6`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-6 h-6 text-purple-600" />
                  <h2 className="text-2xl font-bold">Ask Questions</h2>
                </div>
                <button
                  onClick={() => toggleSection('chat')}
                  className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                >
                  {collapsedSections.chat ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
                </button>
              </div>

              {!collapsedSections.chat && (
                <>
                  {/* Suggested Questions */}
                  {suggestedQuestions.length > 0 && chatHistory.length === 0 && (
                    <div className="mb-4">
                      <p className={`text-sm ${textClass} mb-2`}>Try asking:</p>
                      <div className="flex flex-wrap gap-2">
                        {suggestedQuestions.map((q, idx) => (
                          <button
                            key={idx}
                            onClick={() => setQuestion(q)}
                            className={`text-sm px-3 py-1.5 rounded-full ${darkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-blue-50 hover:bg-blue-100'} transition`}
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {chatHistory.length > 0 && (
                    <div className="mb-4 space-y-4 max-h-96 overflow-y-auto">
                      {chatHistory.map((msg, idx) => (
                        <div key={idx}>
                          {msg.role === 'user' ? (
                            <div className={`${darkMode ? 'bg-blue-900/30' : 'bg-blue-50'} rounded-lg p-3 ml-12`}>
                              <p>{msg.content}</p>
                            </div>
                          ) : (
                            <div className={`${darkMode ? 'bg-gray-700' : 'bg-gray-50'} rounded-lg p-3 mr-12`}>
                              <p className="whitespace-pre-line">{msg.content}</p>
                              {msg.visualization && (
                                <div className="mt-4">
                                  {renderVisualization(msg.visualization, -1)}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleAskQuestion()}
                      placeholder="Ask about correlations, distributions, totals, trends..."
                      className={`flex-1 px-4 py-3 border ${borderClass} rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${darkMode ? 'bg-gray-700' : 'bg-white'}`}
                    />
                    <button
                      onClick={handleAskQuestion}
                      className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
                    >
                      <Send className="w-5 h-5" />
                      Ask
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}