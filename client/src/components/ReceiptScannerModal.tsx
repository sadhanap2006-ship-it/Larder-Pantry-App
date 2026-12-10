import React, { useState, useRef, useEffect } from 'react';
import { 
  Receipt, 
  Camera, 
  Upload, 
  X, 
  Sparkles, 
  CheckCircle2, 
  RefreshCw, 
  ArrowRight,
  ShoppingCart,
  Check,
  Calendar,
  Layers,
  DollarSign
} from 'lucide-react';
import { createWorker } from 'tesseract.js';
import { PantryItem, StorageLocation } from '../types';
import { 
  parseReceiptText, 
  ParsedReceiptLine, 
  convertReceiptLinesToPantryItems 
} from '../utils/receiptParser';
import { TEST_SAMPLES, TestSample } from '../utils/sampleImages';

interface ReceiptScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBulkAddItems: (items: PantryItem[]) => void;
}

export const ReceiptScannerModal: React.FC<ReceiptScannerModalProps> = ({
  isOpen,
  onClose,
  onBulkAddItems,
}) => {
  const [activeMode, setActiveMode] = useState<'sample' | 'upload' | 'camera'>('sample');
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressStatus, setProgressStatus] = useState<string>('');

  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [rawOcrText, setRawOcrText] = useState<string>('');
  const [parsedLines, setParsedLines] = useState<ParsedReceiptLine[]>([]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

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
      setCameraError('Camera not available. Use file upload or test samples.');
      setActiveMode('upload');
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
  };

  const processReceiptWithOcr = async (imageData: string, presetOcrText?: string) => {
    setIsProcessing(true);
    setCapturedImage(imageData);
    setProgressStatus('Reading receipt text...');

    try {
      let text = presetOcrText;

      if (!text) {
        setProgressStatus('Running OCR on receipt...');
        const worker = await createWorker('eng');
        const ret = await worker.recognize(imageData);
        text = ret.data.text;
        await worker.terminate();
      }

      setRawOcrText(text);

      setProgressStatus('Fuzzy-matching grocery items & shelf lives...');
      const lines = parseReceiptText(text);
      setParsedLines(lines);
    } catch (err: any) {
      console.error('Receipt OCR error:', err);
      setProgressStatus('Error reading receipt: ' + err.message);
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
      processReceiptWithOcr(dataUrl);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        processReceiptWithOcr(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectSample = (sample: TestSample) => {
    processReceiptWithOcr(sample.dataUrl, sample.simulatedOcrText);
  };

  const toggleLineSelect = (id: string) => {
    setParsedLines(prev =>
      prev.map(l => (l.id === id ? { ...l, selected: !l.selected } : l))
    );
  };

  const updateLineField = (id: string, field: keyof ParsedReceiptLine, value: any) => {
    setParsedLines(prev =>
      prev.map(l => (l.id === id ? { ...l, [field]: value } : l))
    );
  };

  const handleConfirmBulkAdd = () => {
    const itemsToAdd = convertReceiptLinesToPantryItems(parsedLines);
    if (itemsToAdd.length > 0) {
      onBulkAddItems(itemsToAdd);
      onClose();
    }
  };

  const reset = () => {
    setCapturedImage(null);
    setRawOcrText('');
    setParsedLines([]);
    if (activeMode === 'camera') startCamera();
  };

  if (!isOpen) return null;

  const selectedCount = parsedLines.filter(l => l.selected).length;

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-3xl w-full shadow-2xl border border-oat-200 relative max-h-[92vh] overflow-y-auto">
        
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-stone-400 hover:text-stone-700 p-1.5 rounded-full hover:bg-stone-100 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-2 text-amber-700 mb-1">
          <Receipt className="w-5 h-5 text-amber-600" />
          <span className="text-xs font-bold uppercase tracking-wider">Receipt Parser & Fuzzy Matching</span>
        </div>

        <h3 className="font-display text-2xl font-bold text-stone-900 mb-1">
          Smart Grocery Receipt Scanner
        </h3>
        <p className="text-xs sm:text-sm text-stone-500 mb-4 font-sans">
          Snap your receipt. We parse abbreviations, match products against our food ontology, and assign realistic shelf-life expiration dates.
        </p>

        {/* Mode Selector */}
        {!capturedImage && (
          <div className="flex items-center space-x-2 mb-4 bg-oat-100 p-1 rounded-xl border border-oat-200">
            <button
              onClick={() => setActiveMode('sample')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeMode === 'sample' ? 'bg-white text-amber-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              ⚡ 1-Click Sample Receipt
            </button>
            <button
              onClick={() => setActiveMode('upload')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeMode === 'upload' ? 'bg-white text-amber-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              📁 Upload Receipt Photo
            </button>
            <button
              onClick={() => setActiveMode('camera')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeMode === 'camera' ? 'bg-white text-amber-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              📷 Live Camera
            </button>
          </div>
        )}

        {/* Capture or Sample Area */}
        {!capturedImage && (
          <div className="mb-4">
            {activeMode === 'sample' && (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-stone-600">
                  Select a sample store receipt to test fuzzy parsing instantly:
                </p>
                {TEST_SAMPLES.filter(s => s.type === 'receipt').map(sample => (
                  <button
                    key={sample.id}
                    onClick={() => handleSelectSample(sample)}
                    className="w-full text-left p-4 rounded-2xl border border-amber-200 bg-amber-50/50 hover:bg-amber-100/70 transition flex items-center justify-between group"
                  >
                    <div>
                      <div className="font-bold text-sm text-stone-800 group-hover:text-amber-900">
                        {sample.name}
                      </div>
                      <div className="text-xs text-stone-500 font-sans mt-0.5">
                        {sample.description}
                      </div>
                    </div>
                    <span className="flex items-center space-x-1 text-xs font-bold text-amber-800 bg-amber-200/60 px-3 py-1.5 rounded-xl group-hover:bg-amber-300">
                      <span>Parse Receipt</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ))}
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
                  Upload a photo of your supermarket receipt
                </p>
                <p className="text-xs text-stone-400 mt-1">JPEG, PNG, HEIC</p>
              </div>
            )}

            {activeMode === 'camera' && (
              <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center border border-stone-800">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-4 inset-x-0 flex justify-center">
                  <button
                    onClick={capturePhoto}
                    className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-full font-semibold text-sm shadow-lg flex items-center space-x-2 transition"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Snap Receipt</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <canvas ref={canvasRef} className="hidden" />

        {/* Processing Spinner */}
        {isProcessing && (
          <div className="py-8 text-center bg-[#FAF8F5] rounded-2xl border border-oat-200 mb-4">
            <RefreshCw className="w-8 h-8 text-amber-700 animate-spin mx-auto mb-2" />
            <p className="text-sm font-bold text-stone-800">{progressStatus}</p>
            <p className="text-xs text-stone-500 mt-1">Filtering out register metadata, card numbers, and subtotal lines...</p>
          </div>
        )}

        {/* Parsed Items Breakdown Table */}
        {capturedImage && !isProcessing && (
          <div className="space-y-4">
            
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-display text-lg font-bold text-stone-900">
                  Detected Groceries ({parsedLines.length} items)
                </h4>
                <p className="text-xs text-stone-500">
                  Review matched names, estimated shelf lives, and storage locations before adding to your pantry.
                </p>
              </div>

              <button
                onClick={reset}
                className="text-xs font-semibold text-stone-500 hover:text-stone-800 underline"
              >
                Scan Another Receipt
              </button>
            </div>

            {/* Table of Parsed Items */}
            <div className="border border-oat-200 rounded-2xl overflow-hidden shadow-xs divide-y divide-oat-200 bg-white">
              {parsedLines.map((line) => (
                <div 
                  key={line.id} 
                  className={`p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition ${
                    line.selected ? 'bg-white' : 'bg-stone-50 opacity-60'
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    <input
                      type="checkbox"
                      checked={line.selected}
                      onChange={() => toggleLineSelect(line.id)}
                      className="mt-1 h-4 w-4 rounded text-forest-700 focus:ring-forest-600 cursor-pointer"
                    />
                    <div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="text"
                          value={line.detectedName}
                          onChange={(e) => updateLineField(line.id, 'detectedName', e.target.value)}
                          className="font-bold text-sm text-stone-900 border-b border-dashed border-stone-300 focus:border-forest-600 focus:outline-none bg-transparent"
                        />
                        {line.price !== undefined && (
                          <span className="text-xs text-stone-500 font-mono">
                            ${line.price.toFixed(2)}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-stone-400 font-mono mt-0.5">
                        Raw receipt: "{line.rawLine}"
                      </div>
                    </div>
                  </div>

                  {/* Right metadata controls */}
                  <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
                    <select
                      value={line.location}
                      onChange={(e) => updateLineField(line.id, 'location', e.target.value as StorageLocation)}
                      className="text-xs py-1 px-2 rounded-lg border border-stone-200 bg-stone-50 text-stone-700"
                    >
                      <option value="fridge">🥛 Fridge</option>
                      <option value="freezer">🧊 Freezer</option>
                      <option value="pantry">🌾 Pantry</option>
                      <option value="spices">🧂 Spices</option>
                    </select>

                    <div className="flex items-center space-x-1 text-xs bg-forest-50 text-forest-900 px-2 py-1 rounded-lg border border-forest-200">
                      <Calendar className="w-3 h-3 text-forest-600" />
                      <input
                        type="date"
                        value={line.calculatedExpiryDate}
                        onChange={(e) => updateLineField(line.id, 'calculatedExpiryDate', e.target.value)}
                        className="bg-transparent border-none text-xs p-0 focus:outline-none font-medium cursor-pointer"
                      />
                    </div>
                  </div>

                </div>
              ))}
            </div>

            {/* Bulk Add Action */}
            <div className="pt-2 flex items-center justify-between">
              <span className="text-xs text-stone-500">
                {selectedCount} of {parsedLines.length} items selected
              </span>

              <button
                onClick={handleConfirmBulkAdd}
                disabled={selectedCount === 0}
                className="px-6 py-2.5 bg-forest-800 hover:bg-forest-900 text-white font-semibold text-sm rounded-xl transition shadow-md shadow-forest-900/10 flex items-center space-x-2 disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>Add {selectedCount} Items to Pantry</span>
              </button>
            </div>

            {/* Collapsible raw OCR text */}
            <details className="text-xs text-stone-400 pt-1">
              <summary className="cursor-pointer hover:text-stone-600">
                Show Raw Receipt OCR Text
              </summary>
              <pre className="mt-2 p-2 bg-stone-50 rounded text-[11px] font-mono whitespace-pre-wrap">
                {rawOcrText}
              </pre>
            </details>

          </div>
        )}

      </div>
    </div>
  );
};
