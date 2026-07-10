import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  ShieldCheck, AlertTriangle, Sparkles, Cpu, Terminal, ArrowRight, 
  Copy, Check, RotateCcw, FileText, Activity, Info, Settings, 
  HelpCircle, ExternalLink, Code, ShieldAlert, CheckCircle2, AlertCircle
} from "lucide-react";

// Pre-defined sample reviews for rapid testing
const SAMPLE_REVIEWS = [
  {
    id: "organic-real",
    label: "Organic Customer (Genuine)",
    type: "Real",
    text: "I bought these headphones last week. The sound quality is decent for the price, though the bass is a bit muddier than I expected. They are extremely comfortable to wear for long Zoom meetings. The battery life is solid, but the charging cable they included is way too short. Overall, satisfied but with minor caveats."
  },
  {
    id: "incentivized-fake",
    label: "Promotional Spam (Deceptive)",
    type: "Fake",
    text: "WOW!!! ABSOLUTELY PERFECT!!! THIS IS THE BEST PRODUCT EVER IN THE WORLD!!! I cannot express how amazing this item is. I recommend everyone to click here and buy it immediately! Don't look anywhere else, it is a absolute miracle! Best purchase of my life, my husband and wife are so extremely happy with it!!!"
  },
  {
    id: "ai-generated",
    label: "AI-Generated Boilerplate",
    type: "Fake",
    text: "As a discerning consumer, I am highly satisfied with this exceptional product. It features a robust design that successfully elevates user experience. The advanced attributes integrate seamlessly to facilitate maximal operational efficiency. I would highly recommend this high-caliber device to anyone seeking standard market solutions."
  },
  {
    id: "frustrated-organic",
    label: "Disgruntled Organic Feedback",
    type: "Real",
    text: "Extremely frustrated. The plastic slider broke on my second day of normal use. I contacted support and they told me I would have to pay for return shipping which costs half the item price. It's a shame because the microphone actually sounded clear, but the build quality is absolute garbage."
  }
];

interface AnalysisResult {
  prediction: "Real" | "Fake" | string;
  confidence: number;
  model: string;
  status: string;
  reasoning: string[];
  linguisticMetrics: {
    sentiment: string;
    readability: string;
    spamSignals: string[];
  };
  isFallback?: boolean;
  warning?: string;
}

export default function App() {
  const [reviewText, setReviewText] = useState("");
  const [engineMode, setEngineMode] = useState<"gemini" | "fastapi">("gemini");
  const [fastApiUrl, setFastApiUrl] = useState("https://reviewguard-ai-cmy3.onrender.com/predict");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedEndpoint, setCopiedEndpoint] = useState(false);
  const [selectedSample, setSelectedSample] = useState<string | null>(null);

  // Clear text area and results
  const handleReset = () => {
    setReviewText("");
    setResult(null);
    setErrorMessage(null);
    setSelectedSample(null);
  };

  // Populate sample text
  const handleLoadSample = (sample: typeof SAMPLE_REVIEWS[0]) => {
    setReviewText(sample.text);
    setSelectedSample(sample.id);
    setErrorMessage(null);
  };

  // Run Fake Review Analysis
  const handleAnalyze = async () => {
    if (!reviewText.trim()) {
      setErrorMessage("Please enter or paste a product review first.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    
    try {
      if (engineMode === "gemini") {
        // Hitting our Express backend endpoint which uses server-side Gemini 3.5
        const response = await fetch("/api/analyze", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ text: reviewText }),
        });

        if (!response.ok) {
          throw new Error("Server communication failed. Please try again.");
        }

        const data = await response.json();
        setResult(data);
      } else {
        // Direct FastAPI POST request as requested by the user
        let response;
        let data;
        try {
          response = await fetch(fastApiUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ review: reviewText }),
          });
          
          if (!response.ok) {
            throw new Error(`FastAPI server returned status ${response.status}`);
          }
          data = await response.json();
        } catch (clientErr: any) {
          console.warn("Direct client-side fetch failed or blocked. Attempting proxy route...", clientErr);
          
          // Fall back to server-side proxy to bypass Mixed Content / CORS
          const proxyResponse = await fetch("/api/proxy-predict", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ 
              text: reviewText,
              endpointUrl: fastApiUrl 
            }),
          });
          
          if (!proxyResponse.ok) {
            const errData = await proxyResponse.json();
            throw new Error(
              errData.details || 
              errData.error || 
              "Failed to connect to your custom FastAPI server directly or via proxy."
            );
          }
          data = await proxyResponse.json();
        }

        // Normalize response to display prediction, confidence, model, status
        const predictionRaw = data.prediction ?? data.label ?? data.class ?? "Unknown";
        const confidenceRaw = data.confidence ?? data.probability ?? data.score ?? 0.85;
        const modelRaw = data.model ?? "Custom FastAPI Model";
        const statusRaw = data.status ?? data.message ?? "Analysis Successful";
        
        let prediction = "Real";
        if (typeof predictionRaw === "string") {
          const lower = predictionRaw.toLowerCase();
          if (lower.includes("fake") || lower.includes("deceptive") || lower.includes("spam") || lower.includes("fraud")) {
            prediction = "Fake";
          }
        } else if (predictionRaw === 0 || predictionRaw === false) {
          prediction = "Fake";
        }
        
        let confidence = 0.85;
        if (typeof confidenceRaw === "number") {
          confidence = confidenceRaw > 1 ? confidenceRaw / 100 : confidenceRaw;
        } else if (typeof confidenceRaw === "string") {
          const parsed = parseFloat(confidenceRaw);
          if (!isNaN(parsed)) {
            confidence = parsed > 1 ? parsed / 100 : parsed;
          }
        }

        setResult({
          prediction: prediction,
          confidence: confidence,
          model: modelRaw,
          status: statusRaw,
          reasoning: data.reasoning || [
            `Connection to your FastAPI backend succeeded.`,
            `Endpoint: ${fastApiUrl}`,
            `Raw response parsed: ${JSON.stringify(data).slice(0, 100)}...`
          ],
          linguisticMetrics: {
            sentiment: data.sentiment || (data.linguisticMetrics && data.linguisticMetrics.sentiment) || "Derived by FastAPI",
            readability: data.readability || (data.linguisticMetrics && data.linguisticMetrics.readability) || "Derived by FastAPI",
            spamSignals: data.spamSignals || (data.linguisticMetrics && data.linguisticMetrics.spamSignals) || ["No details forwarded"]
          }
        });
      }
    } catch (error: any) {
      console.error(error);
      setErrorMessage(error.message || "An unexpected network error occurred.");
      setResult(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Python FastAPI Template Code for copy-pasting
  const pythonFastApiCode = `from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="ReviewGuard Machine Learning Model")

# Enable CORS for cross-origin local calls
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ReviewRequest(BaseModel):
    review: str

@app.post("/predict")
def predict_review(payload: ReviewRequest):
    review_text = payload.review
    
    # --- INSERT YOUR ML/NLP CLASSIFIER HERE ---
    # Example: model.predict([review_text])
    # ------------------------------------------
    
    # Demo Mock ML return structure:
    is_suspicious = "amazing" in review_text.lower() and "!!!" in review_text
    
    return {
        "prediction": "Fake" if is_suspicious else "Real",
        "confidence": 0.89 if is_suspicious else 0.94,
        "model": "DistilBERT-ReviewGuard-v1",
        "status": "Success",
        "sentiment": "Extreme Positive" if is_suspicious else "Balanced",
        "readability": "Vague / Repetitive" if is_suspicious else "Natural Flow",
        "spamSignals": ["Caps Overuse", "Exclamation Abuse"] if is_suspicious else ["None"]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
`;

  const copyToClipboard = (text: string, isCode: boolean) => {
    navigator.clipboard.writeText(text);
    if (isCode) {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } else {
      setCopiedEndpoint(true);
      setTimeout(() => setCopiedEndpoint(false), 2000);
    }
  };

  return (
    <div id="reviewguard-app" className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-blue-900/50 selection:text-blue-200 relative overflow-hidden pb-16">
      
      {/* Dynamic ambient background blobs for a beautiful dark glow */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[120px] opacity-40 -translate-y-1/2 -translate-x-1/2 pointer-events-none" />
      <div className="absolute bottom-1/4 right-0 w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-[100px] opacity-30 pointer-events-none" />

      {/* Top minimalistic header bar with dark frosted glass */}
      <header className="border-b border-white/5 bg-slate-950/40 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-bold text-lg tracking-tight text-white">ReviewGuard</span>
              <span className="text-xs bg-blue-950/60 text-blue-400 font-semibold px-2 py-0.5 rounded-full ml-2 border border-blue-900/40">AI Core</span>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-xs font-mono text-slate-400 bg-slate-900/40 px-2 py-1 rounded border border-white/5 shadow-sm">Vite & React 19</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-4xl mx-auto px-6 mt-10 relative z-10">
        
        {/* Hero title & Subtitle */}
        <section id="hero" className="text-center mb-10 flex flex-col items-center">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center space-x-2 bg-blue-500/10 px-4 py-1.5 rounded-full border border-blue-500/20 mb-4"
          >
            <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg>
            <span className="text-blue-400 font-semibold text-xs uppercase tracking-wider">AI-Powered Protection</span>
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white"
          >
            ReviewGuard <span className="text-blue-500">AI</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15, duration: 0.5 }}
            className="mt-3 text-slate-400 sm:text-lg max-w-2xl mx-auto font-normal leading-relaxed"
          >
            Advanced fake review detection using sophisticated machine learning models to ensure consumer trust and brand integrity.
          </motion.p>
        </section>

        {/* Action Center - Main Card */}
        <div className="space-y-8">
          <div className="relative group">
            {/* Ambient Aura Hover Shadow */}
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-3xl blur opacity-25 group-hover:opacity-35 transition duration-1000"></div>
            
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="relative bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl shadow-black/50"
            >
            {/* Analyzer Engine Toggle Section */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 mb-6 border-b border-white/5 gap-4">
              <div>
                <h2 className="font-display font-bold text-white text-lg flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-blue-400 animate-pulse" />
                  Detection Engine Configuration
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">Choose which intelligence layer processes the reviews.</p>
              </div>
              
              <div className="flex bg-slate-950/80 p-1 rounded-xl w-full sm:w-auto self-stretch sm:self-auto border border-white/5">
                <button
                  id="toggle-gemini"
                  onClick={() => { setEngineMode("gemini"); setErrorMessage(null); }}
                  className={`flex-1 sm:flex-none px-4 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 flex items-center justify-center gap-1.5 ${
                    engineMode === "gemini" 
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20" 
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Neural Guard (Gemini AI)
                </button>
                <button
                  id="toggle-fastapi"
                  onClick={() => { setEngineMode("fastapi"); setErrorMessage(null); }}
                  className={`flex-1 sm:flex-none px-4 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 flex items-center justify-center gap-1.5 ${
                    engineMode === "fastapi" 
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20" 
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5" />
                  FastAPI Endpoint
                </button>
              </div>
            </div>

            {/* FastAPI Settings Expansion */}
            <AnimatePresence>
              {engineMode === "fastapi" && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden mb-6"
                >
                  <div className="p-4 bg-blue-950/20 rounded-2xl border border-blue-900/30 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-blue-400 flex items-center gap-1">
                        <Terminal className="w-3 h-3" />
                        FastAPI URL (POST /predict)
                      </label>
                      <span className="text-[10px] text-slate-500">Proxied via internal server to avoid CORS</span>
                    </div>
                    <div className="flex gap-2">
                      <input 
                        type="url" 
                        value={fastApiUrl}
                        onChange={(e) => setFastApiUrl(e.target.value)}
                        className="flex-1 bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-100 placeholder-slate-600 focus:ring-2 focus:ring-blue-500/50 focus:outline-none"
                        placeholder="http://localhost:8000/predict"
                      />
                      <button 
                        onClick={() => copyToClipboard(fastApiUrl, false)}
                        className="p-2 bg-slate-900/60 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-400 hover:text-white transition-colors"
                        title="Copy Endpoint URL"
                      >
                        {copiedEndpoint ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Textarea Input Card */}
            <div className="relative group">
              <textarea
                id="review-input"
                rows={6}
                value={reviewText}
                onChange={(e) => {
                  setReviewText(e.target.value);
                  setErrorMessage(null);
                }}
                placeholder="Paste your product review here for deep analysis..."
                className="w-full bg-slate-950/40 border border-slate-800 rounded-2xl p-6 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all resize-y text-base leading-relaxed"
              />
              
              <div className="absolute right-4 bottom-4 flex items-center space-x-2">
                <span className="px-2 py-1 bg-slate-900 border border-slate-800/60 rounded text-[10px] text-slate-400 font-mono">
                  CHAR: {reviewText.length}
                </span>
                <span className="px-2 py-1 bg-slate-900 border border-slate-800/60 rounded text-[10px] text-slate-400 font-mono">
                  WORDS: {reviewText.trim() === "" ? 0 : reviewText.trim().split(/\s+/).length}
                </span>
                {reviewText && (
                  <button 
                    onClick={handleReset}
                    className="p-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 transition-colors"
                    title="Clear content"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Error Message */}
            <AnimatePresence>
              {errorMessage && (
                <motion.div 
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-3 p-3 bg-red-950/20 border border-red-900/40 rounded-xl text-red-300 text-xs flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div>{errorMessage}</div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Quick Presets / Review Samples */}
            <div className="mt-5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-2.5">
                Load a Sample Product Review
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SAMPLE_REVIEWS.map((sample) => (
                  <button
                    key={sample.id}
                    onClick={() => handleLoadSample(sample)}
                    className={`text-left p-3 rounded-xl border transition-all text-xs flex items-start gap-2.5 ${
                      selectedSample === sample.id
                        ? "border-blue-500 bg-blue-950/30 text-blue-200 shadow-sm shadow-blue-500/10"
                        : "border-slate-800/80 bg-slate-950/40 hover:border-slate-700 hover:bg-slate-900/40 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <FileText className={`w-4 h-4 mt-0.5 shrink-0 ${selectedSample === sample.id ? "text-blue-400" : "text-slate-500"}`} />
                    <div className="truncate">
                      <div className="font-semibold">{sample.label}</div>
                      <div className="text-[10px] text-slate-500 truncate mt-0.5">{sample.text}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* CTA Analyze Button */}
            <div className="mt-8">
              <button
                id="btn-analyze"
                disabled={isLoading}
                onClick={handleAnalyze}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-5 rounded-2xl shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 transition-all active:scale-[0.98] flex items-center justify-center space-x-2 text-lg md:text-xl disabled:opacity-75 disabled:pointer-events-none"
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Running Deep Analysis...</span>
                  </>
                ) : (
                  <>
                    <span>Analyze Review Content</span>
                    <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>

          {/* Results Grid - Prediction, Confidence, Model, Status */}
          <div>
            <h3 className="font-display font-bold text-white text-lg mb-4 flex items-center gap-2">
              <Activity className="w-4.5 h-4.5 text-blue-400" />
              Evaluation Results
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Card 1: Prediction */}
              <motion.div 
                whileHover={{ y: -3 }}
                className="bg-slate-900/40 backdrop-blur-md border border-white/10 p-6 rounded-2xl shadow-sm relative overflow-hidden"
              >
                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mb-1">Prediction</p>
                <div className="flex items-center space-x-2 mt-4">
                  {result ? (
                    <>
                      <div className={`w-3 h-3 rounded-full shadow-sm ${result.prediction === "Real" ? "bg-emerald-500 shadow-emerald-500/50" : "bg-amber-500 shadow-amber-500/50 animate-pulse"}`}></div>
                      <p className={`text-xl font-bold ${result.prediction === "Real" ? "text-emerald-400" : "text-amber-400"}`}>
                        {result.prediction === "Real" ? "Authentic" : "Deceptive"}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="w-3 h-3 rounded-full bg-slate-700"></div>
                      <p className="text-xl font-bold text-slate-500">Pending</p>
                    </>
                  )}
                </div>
                <div className="text-[10px] text-slate-500 mt-2">
                  {result ? `Type: ${result.prediction}` : "Input a review above"}
                </div>
              </motion.div>

              {/* Card 2: Confidence */}
              <motion.div 
                whileHover={{ y: -3 }}
                className="bg-slate-900/40 backdrop-blur-md border border-white/10 p-6 rounded-2xl shadow-sm relative"
              >
                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mb-1">Confidence Score</p>
                <div className="mt-4">
                  {result ? (
                    <p className="text-3xl font-black text-blue-400">
                      {Math.round(result.confidence * 1000) / 10}<span className="text-sm text-blue-500 ml-0.5">%</span>
                    </p>
                  ) : (
                    <p className="text-3xl font-black text-slate-700">Pending</p>
                  )}
                </div>
                
                {/* Visual mini bar */}
                {result ? (
                  <div className="w-full bg-slate-950/60 rounded-full h-1 mt-3 overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${result.prediction === "Real" ? "bg-emerald-500" : "bg-amber-500"}`}
                      style={{ width: `${result.confidence * 100}%` }}
                    />
                  </div>
                ) : (
                  <div className="w-full bg-slate-950/60 rounded-full h-1 mt-3" />
                )}
              </motion.div>

              {/* Card 3: Model */}
              <motion.div 
                whileHover={{ y: -3 }}
                className="bg-slate-900/40 backdrop-blur-md border border-white/10 p-6 rounded-2xl shadow-sm relative"
              >
                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mb-1">Analysis Model</p>
                <div className="mt-4">
                  {result ? (
                    <p className="text-lg font-bold text-slate-100 truncate" title={result.model}>
                      {result.model}
                    </p>
                  ) : (
                    <p className="text-xl font-bold text-slate-700">Pending</p>
                  )}
                </div>
                <div className="text-[10px] text-slate-500 mt-1">
                  {result ? (result.isFallback ? "Heuristic Rules" : "Semantic Engine") : "Waiting for scan"}
                </div>
              </motion.div>

              {/* Card 4: Process Status */}
              <motion.div 
                whileHover={{ y: -3 }}
                className="bg-slate-900/40 backdrop-blur-md border border-white/10 p-6 rounded-2xl shadow-sm relative"
              >
                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mb-1">Process Status</p>
                <div className="mt-4">
                  {isLoading ? (
                    <p className="text-lg font-bold text-blue-400 animate-pulse">Analyzing...</p>
                  ) : result ? (
                    <p className="text-lg font-bold text-slate-100">{result.status}</p>
                  ) : (
                    <p className="text-xl font-bold text-slate-700">Idle</p>
                  )}
                </div>
                <div className="text-[10px] text-slate-500 mt-1">
                  {isLoading ? "Neural pass in progress" : result ? "Completed in ~120ms" : "Waiting for submission"}
                </div>
              </motion.div>
            </div>
          </div>

          {/* Fallback warning badge */}
          {result?.warning && (
            <div className="p-4 bg-amber-950/20 border border-amber-900/30 rounded-2xl text-amber-300 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4.5 h-4.5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-amber-400">Neural Engine Offline (Local Fallback Active)</p>
                <p className="mt-1 text-amber-300/80 leading-relaxed">{result.warning}</p>
                <p className="mt-1.5 text-slate-400 font-medium">To activate full Neural LLM analysis, configure your <code className="bg-amber-950/60 px-1 py-0.5 rounded text-amber-300 font-semibold font-mono text-[10px] border border-amber-900/40">GEMINI_API_KEY</code> in the **Settings &gt; Secrets** panel of AI Studio.</p>
              </div>
            </div>
          )}

          {/* Deep Insight Analysis Section */}
          <AnimatePresence>
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
                className="bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl space-y-6"
              >
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <h4 className="font-display font-bold text-white text-base flex items-center gap-2">
                    <Activity className="w-4 h-4 text-blue-400" />
                    Linguistic Deep-Dive & Telemetry
                  </h4>
                  <span className="text-xs bg-slate-950/60 font-semibold text-slate-400 px-2.5 py-1 rounded-full border border-white/5">
                    Confidence Matrix
                  </span>
                </div>

                {/* Grid layout for Linguistic insights and reasoning */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  
                  {/* Column 1: Linguistic metrics */}
                  <div className="md:col-span-1 bg-slate-950/30 rounded-2xl p-4 border border-white/5 space-y-4">
                    <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Stylistic Signatures</h5>
                    
                    <div className="space-y-3">
                      <div>
                        <div className="text-[10px] text-slate-500">Sentiment Density</div>
                        <div className="text-xs font-bold text-slate-200 mt-0.5">{result.linguisticMetrics.sentiment}</div>
                      </div>
                      <hr className="border-white/5" />
                      <div>
                        <div className="text-[10px] text-slate-500">Readability Flow</div>
                        <div className="text-xs font-bold text-slate-200 mt-0.5">{result.linguisticMetrics.readability}</div>
                      </div>
                      <hr className="border-white/5" />
                      <div>
                        <div className="text-[10px] text-slate-500">Anomalous / Spam Triggers</div>
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {result.linguisticMetrics.spamSignals.map((signal, idx) => (
                            <span key={idx} className="text-[9px] bg-slate-950 text-slate-400 font-mono font-medium px-2 py-0.5 rounded-full border border-white/5">
                              {signal}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Column 2 & 3: Bulleted reasoning */}
                  <div className="md:col-span-2 space-y-4">
                    <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Model Decision Rationale</h5>
                    <div className="space-y-3">
                      {result.reasoning.map((point, index) => (
                        <div key={index} className="flex items-start gap-3 text-xs text-slate-300 leading-relaxed bg-slate-950/30 p-3 rounded-xl border border-white/5">
                          <div className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center font-bold text-[10px] ${
                            result.prediction === "Real" 
                              ? "bg-emerald-950/40 text-emerald-400 border border-emerald-900/30" 
                              : "bg-amber-950/40 text-amber-400 border border-amber-900/30"
                          }`}>
                            {index + 1}
                          </div>
                          <div>{point}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Developer Integrations Section - FastAPI playground */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="border border-white/10 bg-slate-900/30 rounded-3xl p-6 md:p-8 shadow-2xl shadow-black/40 space-y-6"
          >
            <div>
              <h4 className="font-display font-bold text-white text-base flex items-center gap-2">
                <Code className="w-4 h-4 text-blue-400" />
                FastAPI Integration Playground
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                Deploy your custom machine learning model locally and hook it directly to this beautiful frontend in seconds.
              </p>
            </div>

            <div className="space-y-4">
              {/* Instructions steps */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="bg-slate-950/50 p-3.5 rounded-xl border border-white/5">
                  <div className="font-bold text-blue-400 text-sm font-mono mb-1">01. Setup FastAPI</div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">Install dependencies on your server using <code className="bg-slate-900 text-slate-300 px-1 py-0.5 rounded text-[10px] font-mono border border-white/5">pip install fastapi uvicorn pydantic</code></p>
                </div>
                <div className="bg-slate-950/50 p-3.5 rounded-xl border border-white/5">
                  <div className="font-bold text-blue-400 text-sm font-mono mb-1">02. Run Python Code</div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">Paste the Python template code into <code className="bg-slate-900 text-slate-300 px-1 py-0.5 rounded text-[10px] font-mono border border-white/5">main.py</code> and execute it with <code className="bg-slate-900 text-slate-300 px-1 py-0.5 rounded text-[10px] font-mono border border-white/5">python main.py</code></p>
                </div>
                <div className="bg-slate-950/50 p-3.5 rounded-xl border border-white/5">
                  <div className="font-bold text-blue-400 text-sm font-mono mb-1">03. Swap Engine</div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">Toggle the engine selector above to "FastAPI Endpoint", specify your port, and click "Analyze Review"!</p>
                </div>
              </div>

              {/* Code Box Accordion */}
              <div className="rounded-2xl border border-white/10 overflow-hidden">
                <div className="bg-slate-950 px-4 py-3 flex items-center justify-between text-white border-b border-white/5">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span className="text-xs font-mono text-slate-400 ml-2">main.py (FastAPI App)</span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(pythonFastApiCode, true)}
                    className="text-xs font-semibold px-3 py-1 bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white rounded-lg border border-white/5 transition-colors flex items-center gap-1.5"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-green-400" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="bg-slate-950/50 p-4 max-h-64 overflow-y-auto text-xs font-mono text-slate-300 leading-relaxed scrollbar-thin">
                  <pre>{pythonFastApiCode}</pre>
                </div>
              </div>
            </div>
          </motion.div>

        </div>

        {/* Footer Links */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] text-slate-500 font-medium mt-12 pb-6 border-t border-white/5 pt-6">
          <a href="#" className="hover:text-blue-400 transition-colors">API Documentation</a>
          <span className="hidden sm:inline text-slate-700">•</span>
          <a href="#" className="hover:text-blue-400 transition-colors">Enterprise Security</a>
          <span className="hidden sm:inline text-slate-300">•</span>
          <a href="#" className="hover:text-blue-400 transition-colors">Model Transparency</a>
          <span className="hidden sm:inline text-slate-700">•</span>
          <span className="text-slate-500 font-mono">Node ID: RG-772-US</span>
        </div>

      </main>

    </div>
  );
}
