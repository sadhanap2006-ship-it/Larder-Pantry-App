import React, { useState, useRef, useEffect } from 'react';
import { 
  Camera, 
  Upload, 
  X, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  Info, 
  ArrowRight,
  Zap
} from 'lucide-react';
import { createWorker } from 'tesseract.js';
import { PantryItem, StorageLocation } from '../types';
import { parseExpiryDateFromText, ExpiryParseResult } from '../utils/expiryParser';
import { TEST_SAMPLES, TestSample } from '../utils/sampleImages';
import { GROCERY_DICTIONARY } from '../data/groceryDictionary';

interface ExpiryScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveItem: (item: PantryItem) => void;
}

export const ExpiryScannerModal: React.FC<ExpiryScannerModalProps> = ({
  isOpen,
  onClose,
  onSaveItem,
}) => {
  const [activeMode, setActiveMode] = useState<'camera' | 'upload' | 'sample'>('camera');
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressStatus, setProgressStatus] = useState<string>('');
  
  // Scanned Image / OCR state
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [rawOcrText, setRawOcrText] = useState<string>('');
  const [parseResult, setParseResult] = useState<ExpiryParseResult | null>(null);

  // Form Fields for Confirmation
  const [itemName, setItemName] = useState('');
  const [location, setLocation] = useState<StorageLocation>('fridge');
  const [category, setCategory] = useState('Groceries');
  const [confirmedExpiryDate, setConfirmedExpiryDate] = useState('');

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Start / stop camera stream
  useEffect(() => {
    if (isOpen && activeMode === 'camera' && !capturedImage) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, activeMode, capturedImage]);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err: any) {
      console.warn('Camera access error:', err);
      setCameraError('Camera access not granted or unavailable. You can use image upload or quick sample labels.');
      setActiveMode('upload');
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
  };

  const processImageWithOcr = async (imageData: string, presetOcrText?: string) => {
    setIsProcessing(true);
    setCapturedImage(imageData);
    setProgressStatus('Initializing OCR engine...');

    try {
      let text = presetOcrText;

      if (!text) {
        // Run Tesseract.js in browser
        setProgressStatus('Reading text from packaging label...');
        const worker = await createWorker('eng');
        const ret = await worker.recognize(imageData);
        text = ret.data.text;
        await worker.terminate();
      }

      setRawOcrText(text);

      // Run our robust custom date parsing engine!
      const parsed = parseExpiryDateFromText(text);
      setParseResult(parsed);

      if (parsed.parsedDate) {
        setConfirmedExpiryDate(parsed.parsedDate);
      } else {
        // Fallback to today + 7 days
        const d = new Date();
        d.setDate(d.getDate() + 7);
        setConfirmedExpiryDate(d.toISOString().split('T')[0]);
      }

      // Try guessing product name if present in label
      const lower = text.toLowerCase();
      const match = GROCERY_DICTIONARY.find(g => lower.includes(g.name.toLowerCase()));
      if (match) {
        setItemName(match.name);
        setCategory(match.category);
        setLocation(match.defaultLocation);
      }
    } catch (err: any) {
      console.error('OCR Processing error:', err);
      setProgressStatus('Could not read image: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      stopCamera();
      processImageWithOcr(dataUrl);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        processImageWithOcr(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectSample = (sample: TestSample) => {
    processImageWithOcr(sample.dataUrl, sample.simulatedOcrText);
  };

  const resetScanner = () => {
    setCapturedImage(null);
    setRawOcrText('');
    setParseResult(null);
    setItemName('');
    if (activeMode === 'camera') {
      startCamera();
    }
  };

  const handleConfirmSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim() || !confirmedExpiryDate) return;

    const newItem: PantryItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: itemName.trim(),
      category: category.trim() || 'Groceries',
      location,
      quantity: 1,
      unit: 'items',
      expiryDate: confirmedExpiryDate,
      addedDate: new Date().toISOString().split('T')[0],
      confidenceScore: parseResult?.confidence,
      notes: parseResult?.details ? `OCR Scan: ${parseResult.details}` : undefined,
    };

    onSaveItem(newItem);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl border border-oat-200 relative max-h-[92vh] overflow-y-auto">
        
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-stone-400 hover:text-stone-700 p-1.5 rounded-full hover:bg-stone-100 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-2 text-emerald-800 mb-1">
          <Camera className="w-5 h-5 text-emerald-600" />
          <span className="text-xs font-bold uppercase tracking-wider">Vision OCR Engine</span>
        </div>

        <h3 className="font-display text-2xl font-bold text-stone-900 mb-1">
          Camera Expiry Scanner
        </h3>
        <p className="text-xs sm:text-sm text-stone-500 mb-4 font-sans">
          Point at a printed date stamp. Our engine handles messy manufacturing vs expiry dates, OCR misreads, and "best before X months" offsets.
        </p>

        {/* Mode Selector */}
        {!capturedImage && (
          <div className="flex items-center space-x-2 mb-4 bg-oat-100 p-1 rounded-xl border border-oat-200">
            <button
              onClick={() => { setActiveMode('camera'); }}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeMode === 'camera' ? 'bg-white text-forest-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              📷 Live Camera
            </button>
            <button
              onClick={() => { setActiveMode('upload'); }}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeMode === 'upload' ? 'bg-white text-forest-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              📁 Upload Photo
            </button>
            <button
              onClick={() => { setActiveMode('sample'); }}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeMode === 'sample' ? 'bg-white text-forest-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              ⚡ Test Samples
            </button>
          </div>
        )}

        {/* Viewfinder / Capture Area */}
        {!capturedImage && (
          <div className="mb-4">
            {activeMode === 'camera' && (
              <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center border border-stone-800 shadow-inner">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                
                {/* Target Reticle Overlay */}
                <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center p-6">
                  <div className="w-3/4 h-24 border-2 border-emerald-400/90 rounded-xl border-dashed bg-emerald-950/10 backdrop-blur-[1px] flex items-center justify-center">
                    <span className="text-[11px] font-semibold text-emerald-200 uppercase tracking-widest bg-black/60 px-2 py-0.5 rounded">
                      Align Date Stamp Here
                    </span>
                  </div>
                </div>

                <div className="absolute bottom-4 inset-x-0 flex justify-center">
                  <button
                    onClick={capturePhoto}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full font-semibold text-sm shadow-lg flex items-center space-x-2 transition transform active:scale-95"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Capture & Parse</span>
                  </button>
                </div>
              </div>
            )}

            {activeMode === 'upload' && (
              <div className="border-2 border-dashed border-stone-300 rounded-2xl p-8 text-center bg-[#FAF8F5] hover:bg-stone-100 transition cursor-pointer relative">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <Upload className="w-8 h-8 text-stone-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-stone-700">
                  Drop a product label photo here, or click to browse
                </p>
                <p className="text-xs text-stone-400 mt-1">PNG, JPG, HEIC up to 10MB</p>
              </div>
            )}

            {activeMode === 'sample' && (
              <div className="space-y-3">
                <div className="text-xs font-semibold text-stone-600 mb-1">
                  Select a real-world test packaging label:
                </div>
                {TEST_SAMPLES.filter(s => s.type === 'expiry_label').map(sample => (
                  <button
                    key={sample.id}
                    onClick={() => handleSelectSample(sample)}
                    className="w-full text-left p-3.5 rounded-xl border border-oat-300 bg-[#FAF8F5] hover:bg-forest-50 hover:border-forest-300 transition flex items-center justify-between group"
                  >
                    <div>
                      <div className="font-bold text-sm text-stone-800 group-hover:text-forest-900">
                        {sample.name}
                      </div>
                      <div className="text-xs text-stone-500 font-sans mt-0.5">
                        {sample.description}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-forest-700 ml-2 flex-shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Hidden Canvas for Frame Capture */}
        <canvas ref={canvasRef} className="hidden" />

        {/* Processing Spinner */}
        {isProcessing && (
          <div className="py-8 text-center bg-[#FAF8F5] rounded-2xl border border-oat-200 mb-4">
            <RefreshCw className="w-8 h-8 text-forest-700 animate-spin mx-auto mb-2" />
            <p className="text-sm font-bold text-stone-800">{progressStatus}</p>
            <p className="text-xs text-stone-500 mt-1">Parsing OCR text through date heuristics...</p>
          </div>
        )}

        {/* OCR Result and Confirmation Form */}
        {capturedImage && !isProcessing && parseResult && (
          <div className="space-y-4">
            
            {/* Parsed Insight Box */}
            <div className={`p-4 rounded-2xl border ${
              parseResult.parsedDate 
                ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950' 
                : 'bg-amber-50 border-amber-300 text-amber-900'
            }`}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center space-x-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-bold uppercase tracking-wider">
                      {parseResult.type === 'explicit_expiry' ? 'Explicit Expiry Found' :
                       parseResult.type === 'computed_from_mfg' ? 'Computed from MFG Date' :
                       parseResult.type === 'isolated_date' ? 'Date Detected' : 'No Date Found'}
                    </span>
                  </div>

                  <div className="font-display text-2xl font-bold mt-1 text-stone-900">
                    {parseResult.parsedDate || 'Could not detect date'}
                  </div>

                  <p className="text-xs text-stone-600 mt-1">
                    {parseResult.details}
                  </p>
                  {parseResult.detectedMfgDate && (
                    <p className="text-xs text-stone-500 mt-0.5">
                      🏭 Packaging/Mfg Date detected: <span className="font-mono font-semibold">{parseResult.detectedMfgDate}</span>
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-white text-stone-700 border border-stone-200">
                    Confidence: {Math.round((parseResult.confidence || 0) * 100)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Confirmation Form */}
            <form onSubmit={handleConfirmSave} className="space-y-3 bg-[#FAF8F5] p-4 rounded-2xl border border-oat-200">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-700">
                Confirm Pantry Details
              </h4>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Item Name *
                </label>
                <input
                  type="text"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="e.g. Organic Oat Beverage, Cereal, Yogurt..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-forest-600 font-medium"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Location
                  </label>
                  <select
                    value={location}
                    onChange={(e) => setLocation(e.target.value as StorageLocation)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-forest-600"
                  >
                    <option value="fridge">🥛 Fridge</option>
                    <option value="freezer">🧊 Freezer</option>
                    <option value="pantry">🌾 Pantry</option>
                    <option value="spices">🧂 Spices</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Best By / Expiry Date *
                  </label>
                  <input
                    type="date"
                    value={confirmedExpiryDate}
                    onChange={(e) => setConfirmedExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-forest-600 font-medium"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={resetScanner}
                  className="px-4 py-2 text-xs font-semibold text-stone-600 bg-stone-200 hover:bg-stone-300 rounded-xl transition"
                >
                  Rescan
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 text-xs sm:text-sm font-semibold text-white bg-forest-800 hover:bg-forest-900 rounded-xl transition shadow-md shadow-forest-900/10"
                >
                  Save to Pantry
                </button>
              </div>
            </form>

            {/* Accordion Raw OCR Output */}
            <details className="text-xs text-stone-500 bg-white p-2.5 rounded-xl border border-oat-200">
              <summary className="cursor-pointer font-semibold hover:text-stone-800">
                View Raw Scanned Text
              </summary>
              <pre className="mt-2 p-2 bg-stone-50 rounded border border-stone-200 font-mono text-[11px] whitespace-pre-wrap">
                {rawOcrText || '(Empty)'}
              </pre>
            </details>

          </div>
        )}

      </div>
    </div>
  );
};
