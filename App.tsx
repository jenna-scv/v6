
import React, { useState, useRef, useEffect } from 'react';
import { Upload, FileText, Download, Loader2, RefreshCw, AlertCircle, Copy, Check, Star, Key } from 'lucide-react';
import { AppData } from './types';
import { parseCSV } from './services/csvParser';
import { processReviews } from './services/analytics';
import { analyzeReviews } from './services/gemini';
import { generatePDF } from './services/pdfGenerator';
import { ChartsView } from './components/ChartsView';
import html2canvas from 'html2canvas';

export default function App() {
  // Navigation & UI State
  const [step, setStep] = useState<'upload' | 'processing' | 'preview'>('upload');
  const [loadingMsg, setLoadingMsg] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [appData, setAppData] = useState<AppData | null>(null);
  const [copied, setCopied] = useState(false);
  
  // Safe check for the API key that won't crash the build
  const [hasKey, setHasKey] = useState<boolean>(() => {
    try {
      return !!process.env.API_KEY;
    } catch {
      return false;
    }
  });
  
  // Input State
  const [clientName, setClientName] = useState('');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  
  // Date Defaults
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth();
  const currentQuarter = Math.floor(currentMonth / 3) + 1;

  const [targetYear, setTargetYear] = useState<number>(currentYear);
  const [targetQuarter, setTargetQuarter] = useState<number>(currentQuarter);

  // Refs
  const chartsRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLPreElement>(null);

  // Synchronize key state
  useEffect(() => {
    const checkKey = async () => {
      let keyFound = false;
      try {
        if (process.env.API_KEY) keyFound = true;
      } catch (e) {}

      if (!keyFound && typeof window !== 'undefined' && (window as any).aistudio) {
        const selected = await (window as any).aistudio.hasSelectedApiKey();
        keyFound = !!selected;
      }
      
      setHasKey(keyFound);
    };
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    if (typeof window !== 'undefined' && (window as any).aistudio) {
      await (window as any).aistudio.openSelectKey();
      setHasKey(true);
      setError(null);
    } else {
      setError("To use this on Vercel, please add 'API_KEY' to your Project Environment Variables.");
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setCsvFile(e.target.files[0]);
      setError(null);
    }
  };

  const runAnalysis = async () => {
    if (!csvFile || !clientName) {
      setError("Please provide a client name and upload a reviews CSV file.");
      return;
    }

    setStep('processing');
    setError(null);
    setLoadingMsg("Parsing CSV data...");

    try {
      const text = await csvFile.text();
      const rawReviews = parseCSV(text);
      
      setLoadingMsg("Calculating metrics...");
      const processed = processReviews(rawReviews, clientName, targetYear, targetQuarter);
      
      setLoadingMsg("AI Insights with Gemini...");
      const analysis = await analyzeReviews(
        processed.quarterlyReviews,
        processed.previousQuarterReviews,
        clientName,
        { year: targetYear, quarter: targetQuarter }
      );
      
      setAppData({ ...processed, analysis });
      setStep('preview');
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes("API Key") || err.message?.includes("apiKey")) {
        setHasKey(false);
      }
      setError(err.message || "An error occurred during analysis.");
      setStep('upload');
    }
  };

  const handleDownloadPDF = async () => {
    if (!appData || !chartsRef.current) return;
    
    setLoadingMsg("Finalizing PDF report...");
    try {
      const canvas = await html2canvas(chartsRef.current, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      await generatePDF(appData, imgData);
    } catch (err) {
      console.error("PDF Generation Error:", err);
      alert("Failed to generate PDF. See console for details.");
    } finally {
      setLoadingMsg("");
    }
  };

  const handleCopyEmail = () => {
    if (emailRef.current) {
      navigator.clipboard.writeText(emailRef.current.innerText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (step === 'upload') {
    return (
      <div className="min-h-screen bg-brindle-light flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-xl shadow-2xl p-8 border border-brindle-muted/10">
          <div className="flex items-center gap-3 mb-8">
            <div className="bg-brindle-dark p-2 rounded-lg">
              <Star className="text-brindle-orange w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-brindle-dark">Quarterly Audit</h1>
          </div>

          <div className="space-y-6">
            {!hasKey && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2 text-amber-800 font-bold text-sm">
                  <Key className="w-4 h-4" /> API Key Required
                </div>
                <p className="text-[10px] text-amber-700 leading-relaxed font-medium">
                  Reputation analysis requires a Google Gemini API Key. 
                  {typeof window !== 'undefined' && (window as any).aistudio 
                    ? " Please select a key using the button below." 
                    : " If you are seeing this on Vercel, ensure you've added the 'API_KEY' environment variable."}
                  <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="underline ml-1 block mt-1">Check Billing Documentation ></a>
                </p>
                {typeof window !== 'undefined' && (window as any).aistudio && (
                  <button 
                    onClick={handleSelectKey}
                    className="w-full bg-amber-600 hover:bg-amber-700 text-white py-2.5 rounded-lg font-bold text-xs shadow-sm transition-all active:scale-95"
                  >
                    Select API Key
                  </button>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-brindle-text uppercase tracking-widest mb-2">Client Name</label>
              <input 
                type="text" 
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. The Grand Apartments"
                className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-brindle-orange focus:ring-1 focus:ring-brindle-orange outline-none transition-all"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-brindle-text uppercase tracking-widest mb-2">Year</label>
                <select 
                  value={targetYear}
                  onChange={(e) => setTargetYear(parseInt(e.target.value))}
                  className="w-full px-4 py-3 rounded-lg border border-gray-200 outline-none"
                >
                  {[currentYear, currentYear - 1, currentYear - 2].map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-brindle-text uppercase tracking-widest mb-2">Quarter</label>
                <select 
                  value={targetQuarter}
                  onChange={(e) => setTargetQuarter(parseInt(e.target.value))}
                  className="w-full px-4 py-3 rounded-lg border border-gray-200 outline-none"
                >
                  {[1, 2, 3, 4].map(q => <option key={q} value={q}>Q{q}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-brindle-text uppercase tracking-widest mb-2">Reviews CSV</label>
              <div className="relative border-2 border-dashed border-gray-200 rounded-xl p-10 hover:border-brindle-orange transition-colors group">
                <input 
                  type="file" 
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="flex flex-col items-center gap-3 pointer-events-none">
                  <Upload className="w-10 h-10 text-gray-300 group-hover:text-brindle-orange transition-colors" />
                  <span className="text-sm text-gray-500 font-medium">
                    {csvFile ? csvFile.name : "Drop CSV or Click to Browse"}
                  </span>
                </div>
              </div>
            </div>

            {error && (
              <div className="p-4 bg-red-50 border border-red-100 rounded-lg flex gap-3 text-red-700 text-sm">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <button 
              onClick={runAnalysis}
              className={`w-full py-4 rounded-lg font-bold text-white shadow-lg transition-all flex items-center justify-center gap-2 active:scale-95 ${!hasKey ? 'bg-gray-400 cursor-not-allowed' : 'bg-brindle-dark hover:bg-black'}`}
              disabled={!hasKey}
            >
              Analyze Reputation
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'processing') {
    return (
      <div className="min-h-screen bg-brindle-light flex flex-col items-center justify-center p-6 text-center">
        <Loader2 className="w-14 h-14 text-brindle-orange animate-spin mb-6" />
        <h2 className="text-2xl font-bold text-brindle-dark mb-2 tracking-tight">Generating Report</h2>
        <p className="text-brindle-text animate-pulse font-medium">{loadingMsg}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-6 py-4 sticky top-0 z-10 shadow-sm">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="font-black text-xl text-brindle-dark tracking-tighter">BRINDLE <span className="text-brindle-orange font-normal">DIGITAL</span></span>
          </div>
          <div className="flex gap-4">
             <button 
              onClick={() => setStep('upload')}
              className="flex items-center gap-2 text-sm font-bold text-brindle-text hover:text-brindle-dark transition-colors"
            >
              <RefreshCw className="w-4 h-4" /> Start Over
            </button>
            <button 
              onClick={handleDownloadPDF}
              className="bg-brindle-orange hover:bg-orange-600 text-white px-6 py-2.5 rounded-lg font-bold flex items-center gap-2 shadow-lg hover:shadow-orange-200 transition-all active:scale-95"
            >
              <Download className="w-4 h-4" /> Download PDF
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto p-8 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
           {[
             { label: 'Q' + appData?.quarter + ' Reviews', val: appData?.metrics.currentQuarterTotal },
             { label: 'Avg Rating', val: appData?.metrics.currentQuarterAvg.toFixed(2) },
             { label: 'YTD Total', val: appData?.metrics.ytdTotal },
             { label: 'YTD Avg', val: appData?.metrics.ytdAvg.toFixed(2) },
           ].map((m, i) => (
             <div key={i} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                <p className="text-[10px] font-black text-brindle-text uppercase tracking-widest">{m.label}</p>
                <p className="text-3xl font-bold text-brindle-dark mt-1">{m.val}</p>
             </div>
           ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-10">
            <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="bg-brindle-dark px-8 py-5 flex items-center justify-between">
                <h3 className="text-white font-bold flex items-center gap-2 tracking-tight">
                  <FileText className="w-5 h-5 text-brindle-orange" /> Executive Summary
                </h3>
                <span className="text-[10px] text-white/50 font-bold uppercase tracking-widest">Confidential Audit</span>
              </div>
              <div className="p-8 space-y-5">
                {appData?.analysis?.executiveSummary.map((p, i) => (
                  <p key={i} className="text-brindle-text leading-relaxed font-medium">{p}</p>
                ))}
              </div>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
                <h4 className="font-bold text-brindle-dark mb-6 border-b border-gray-50 pb-3 flex items-center gap-2 uppercase text-xs tracking-widest">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div> What Went Right
                </h4>
                <ul className="space-y-4">
                  {appData?.analysis?.wins.map((w, i) => (
                    <li key={i} className="text-sm text-brindle-text flex gap-3 leading-snug">
                      <span className="text-emerald-500 font-black">•</span> {w}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
                <h4 className="font-bold text-brindle-dark mb-6 border-b border-gray-50 pb-3 flex items-center gap-2 uppercase text-xs tracking-widest">
                  <div className="w-2.5 h-2.5 rounded-full bg-brindle-orange"></div> Opportunities
                </h4>
                <ul className="space-y-4">
                  {appData?.analysis?.trends.map((t, i) => (
                    <li key={i} className="text-sm text-brindle-text flex gap-3 leading-snug">
                      <span className="text-brindle-orange font-black">•</span> {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <section>
              <h3 className="text-xl font-bold text-brindle-dark mb-6 tracking-tight">Customer Voices</h3>
              <div className="space-y-6">
                {appData?.topReviews.map((r, i) => (
                  <div key={i} className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm relative overflow-hidden group hover:border-brindle-orange/30 transition-colors">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-brindle-orange"></div>
                    <div className="flex gap-1 mb-3">
                      {[...Array(5)].map((_, j) => <Star key={j} className="w-3.5 h-3.5 fill-brindle-orange text-brindle-orange" />)}
                    </div>
                    <p className="text-brindle-text italic text-base mb-6 leading-relaxed">"{r.text}"</p>
                    <div className="flex justify-between items-center border-t border-gray-50 pt-4">
                      <p className="text-xs font-bold text-brindle-dark">— {r.reviewer}</p>
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{r.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="space-y-10">
            <section className="bg-brindle-dark rounded-2xl shadow-2xl p-8 text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Copy className="w-20 h-20" />
              </div>
              <div className="flex justify-between items-center mb-6 relative z-10">
                <h3 className="font-black text-xs uppercase tracking-[0.2em] text-brindle-orange">Email Draft</h3>
                <button 
                  onClick={handleCopyEmail}
                  className="p-2.5 hover:bg-white/10 rounded-xl transition-colors group"
                >
                  {copied ? <Check className="w-5 h-5 text-emerald-400" /> : <Copy className="w-5 h-5 text-white/40 group-hover:text-white" />}
                </button>
              </div>
              <div className="bg-black/20 rounded-xl p-5 text-xs font-mono leading-relaxed text-gray-300 border border-white/5 relative z-10">
                <pre ref={emailRef} className="whitespace-pre-wrap">
                  Hi Team,{"\n\n"}
                  Here is the reputation update for Q{appData?.quarter} {appData?.year}.{"\n\n"}
                  {appData?.analysis?.emailContent.feedbackHighlights}{"\n\n"}
                  {appData?.analysis?.emailContent.opportunities}{"\n\n"}
                  Best,{"\n"}
                  [Your Name]
                </pre>
              </div>
            </section>

            <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
              <p className="text-[10px] font-black text-brindle-text uppercase tracking-widest mb-2">Audit KPI Goal</p>
              <h4 className="text-lg font-bold text-brindle-dark mb-6 tracking-tight">Targeting +0.1 Growth</h4>
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-brindle-light text-brindle-orange font-bold text-3xl mb-6 shadow-inner">
                {appData?.metrics.reviewsToImprove}
              </div>
              <p className="text-sm text-brindle-text font-medium px-4">
                New 5-star reviews needed to improve your overall YTD score.
              </p>
            </section>
          </div>
        </div>

        <div ref={chartsRef} className="opacity-0 pointer-events-none absolute -left-[5000px]">
           {appData && <ChartsView data={appData} />}
        </div>
      </main>
    </div>
  );
}
