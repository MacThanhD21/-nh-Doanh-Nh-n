import React, { useState, useCallback, ChangeEvent } from 'react';
import { GoogleGenAI } from '@google/genai';
import { 
    STYLE_OPTIONS, 
    ASPECT_RATIO_OPTIONS, 
    RESOLUTION_OPTIONS, 
    ACCESSORY_OPTIONS,
    CAMERA_ANGLES,
    POSES,
    EXPRESSIONS
} from './constants';
import { generateBusinessmanImage } from './services/geminiService';

// --- Helper Functions and Components (defined outside App to prevent re-creation on re-renders) ---

const resizeAndCompressImage = (file: File, maxSize: number = 1024): Promise<{ base64: string; preview: string; mimeType: string }> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target?.result as string;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let { width, height } = img;

                if (width > height) {
                    if (width > maxSize) {
                        height = Math.round((height * maxSize) / width);
                        width = maxSize;
                    }
                } else {
                    if (height > maxSize) {
                        width = Math.round((width * maxSize) / height);
                        height = maxSize;
                    }
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                   return reject(new Error('Could not get canvas context'));
                }
                ctx.drawImage(img, 0, 0, width, height);
                
                const preview = canvas.toDataURL(file.type, 0.92); // Use high quality for preview
                const base64 = preview.split(',')[1];

                resolve({ base64, preview, mimeType: file.type });
            };
            img.onerror = (error) => reject(error);
        };
        reader.onerror = (error) => reject(error);
    });
};


const CameraIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 12a3 3 0 100-6 3 3 0 000 6z" />
    <path fillRule="evenodd" d="M2.25 4.5A2.25 2.25 0 014.5 2.25h15A2.25 2.25 0 0121.75 4.5v15a2.25 2.25 0 01-2.25 2.25h-15A2.25 2.25 0 012.25 19.5v-15zm10.5-1.5a.75.75 0 00-1.5 0v1.5h-1.5a.75.75 0 000 1.5h1.5v1.5a.75.75 0 001.5 0v-1.5h1.5a.75.75 0 000-1.5h-1.5v-1.5zM12 9a4.5 4.5 0 100 9 4.5 4.5 0 000-9z" clipRule="evenodd" />
  </svg>
);

const FacebookIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
  </svg>
);

const ZaloIcon: React.FC<{ className?: string }> = ({ className }) => (
 <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">
    <path d="M0 24C0 10.745 10.745 0 24 0s24 10.745 24 24-10.745 24-24 24S0 37.255 0 24z" fill="#0068FF"></path>
    <path d="M33.434 22.373l-2.454-2.29-3.266 3.103a1.47 1.47 0 01-1.956 0l-3.298-3.13-5.22 4.972a.854.854 0 000 1.258l5.22 4.972 3.298-3.13a1.47 1.47 0 011.956 0l3.266 3.104 2.454-2.29a2.938 2.938 0 000-4.568z" fill="#fff"></path>
    <path d="M22.75 14.5a3.75 3.75 0 100 7.5 3.75 3.75 0 000-7.5z" fill="#fff"></path>
  </svg>
);

const Spinner: React.FC = () => (
    <svg className="animate-spin h-8 w-8 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

interface HeaderProps {}
const Header: React.FC<HeaderProps> = () => (
    <header className="sticky top-0 z-50 bg-surface/80 backdrop-blur-sm shadow-md py-3 px-4 sm:px-8">
        <div className="container mx-auto flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
            <a href="https://zalo.me/g/auvzpn118" target="_blank" rel="noopener noreferrer" className="group flex items-center gap-2 text-text hover:text-primary transition-colors font-semibold">
                <ZaloIcon className="w-5 h-5" />
                <span>THAM GIA NGAY CỘNG ĐỒNG AI THỰC CHIẾN</span>
            </a>
            <span className="hidden sm:inline text-border">|</span>
            <a href="https://www.facebook.com/nguyen.quocthien.58" target="_blank" rel="noopener noreferrer" className="group flex items-center gap-2 text-text hover:text-primary transition-colors font-semibold">
                 <FacebookIcon className="w-5 h-5 text-[#1877F2]" />
                <span>Facebook: Quốc Thiện</span>
            </a>
            <span className="hidden sm:inline text-border">|</span>
            <a href="https://zalo.me/0968065274" target="_blank" rel="noopener noreferrer" className="group flex items-center gap-2 text-text hover:text-primary transition-colors font-semibold">
                <ZaloIcon className="w-5 h-5" />
                <span>Zalo: 0968065274</span>
            </a>
        </div>
    </header>
);

// --- Main App Component ---

function App() {
  const [faceImageBase64, setFaceImageBase64] = useState<string | null>(null);
  const [faceImageType, setFaceImageType] = useState<string | null>(null);
  const [faceImagePreview, setFaceImagePreview] = useState<string | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<string>(STYLE_OPTIONS[0]);
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [aspectRatio, setAspectRatio] = useState<string>('4:5');
  const [selectedAccessories, setSelectedAccessories] = useState<string[]>([]);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isProcessingImage, setIsProcessingImage] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        setIsProcessingImage(true);
        setError(null);
        setGeneratedImage(null);
        try {
            const { base64, preview, mimeType } = await resizeAndCompressImage(file);
            setFaceImageBase64(base64);
            setFaceImagePreview(preview);
            setFaceImageType(mimeType);
        } catch (err) {
            setError("Không thể xử lý ảnh. Vui lòng thử một ảnh khác.");
            console.error(err);
        } finally {
            setIsProcessingImage(false);
        }
    }
  };
  
  const handleAccessoryChange = (e: ChangeEvent<HTMLInputElement>) => {
      const { value, checked } = e.target;
      setSelectedAccessories(prev =>
          checked ? [...prev, value] : prev.filter(item => item !== value)
      );
  };

  const constructPrompt = useCallback(() => {
    let basePrompt = `YÊU CẦU BẮT BUỘC: GIỮ NGUYÊN GƯƠNG MẶT từ ảnh tải lên (không thay đổi khuôn mặt, bóp méo, hay tuổi tác). Tạo ra một bức ảnh chân dung doanh nhân nam đẳng cấp, chất lượng ảnh 8K siêu thực, độ chi tiết cực cao, nhiếp ảnh chuyên nghiệp. Sử dụng ánh sáng điện ảnh, bố cục cân đối, màu sắc sống động. Chất liệu trang phục phải là hi-end, sang trọng. TUYỆT ĐỐI không có chữ/logo/viền. Tỉ lệ khung: ${aspectRatio}. THẦN THÁI VÀ BIỂU CẢM: Luôn tạo ra biểu cảm tươi tắn, rạng rỡ, vui vẻ, thần thái tự tin, sang trọng và đỉnh cao. `;
    
    if (selectedAccessories.length > 0) {
        basePrompt += `Thêm các phụ kiện sau: ${selectedAccessories.join(', ')}. `;
    }

    if (customPrompt.trim()) {
      return basePrompt + `ƯU TIÊN mô tả sau: ${customPrompt.trim()}`;
    }

    const randomAngle = CAMERA_ANGLES[Math.floor(Math.random() * CAMERA_ANGLES.length)];
    const randomPose = POSES[Math.floor(Math.random() * POSES.length)];
    const randomExpression = EXPRESSIONS[Math.floor(Math.random() * EXPRESSIONS.length)];
    
    const creativeInstruction = `Hãy sáng tạo bằng cách kết hợp phong cách chính với các yếu tố sau: Góc chụp - ${randomAngle}; Dáng chụp - ${randomPose}; Biểu cảm - ${randomExpression}.`;

    return basePrompt + creativeInstruction + ` Phong cách chính là: ${selectedStyle}`;
  }, [customPrompt, selectedStyle, aspectRatio, selectedAccessories]);

  const handleGenerateClick = async () => {
    if (!faceImageBase64 || !faceImageType) {
      setError("Vui lòng tải ảnh chân dung trước.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setGeneratedImage(null);

    try {
      const prompt = constructPrompt();
      const resultBase64 = await generateBusinessmanImage(faceImageBase64, faceImageType, prompt);

      if (resultBase64) {
        setGeneratedImage(`data:image/png;base64,${resultBase64}`);
      } else {
        setError("AI không thể tạo ảnh từ yêu cầu này. Vui lòng thử lại với ảnh hoặc mô tả khác.");
      }
    } catch (e: any) {
      console.error(e);
      setError(`Đã xảy ra lỗi: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadClick = () => {
    if (!generatedImage) return;
    const link = document.createElement('a');
    link.href = generatedImage;
    link.download = 'NGUYEN-QUOC-THIEN_doanh-nhan-nam_8K.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const handleResetClick = () => {
    setFaceImageBase64(null);
    setFaceImageType(null);
    setFaceImagePreview(null);
    setSelectedStyle(STYLE_OPTIONS[0]);
    setCustomPrompt('');
    setAspectRatio('4:5');
    setSelectedAccessories([]);
    setGeneratedImage(null);
    setError(null);
    setIsLoading(false);
    const fileInput = document.getElementById('face-upload-input') as HTMLInputElement;
    if (fileInput) {
        fileInput.value = '';
    }
  };


  return (
    <div className="min-h-screen bg-background text-text font-sans">
      <Header />
      <main className="container mx-auto p-4 sm:p-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-primary tracking-tight">
            ẢNH DOANH NHÂN NAM ĐẲNG CẤP
          </h1>
          <p className="text-text-secondary mt-2 max-w-2xl mx-auto">
            Tạo chân dung doanh nhân chuyên nghiệp với công nghệ AI chỉ trong vài giây.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            {/* --- Column 1: Controls --- */}
            <div className="lg:col-span-2 bg-surface rounded-lg shadow-xl p-6 sm:p-8 self-start">
                <div className="flex flex-col gap-6">
                    {/* Image Upload */}
                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-2">
                            1. Tải ảnh chân dung (rõ mặt)
                        </label>
                        <label
                            htmlFor="face-upload-input"
                            className="cursor-pointer group aspect-[4/5] bg-background border-2 border-dashed border-border rounded-lg flex flex-col items-center justify-center transition-colors hover:border-primary relative"
                        >
                            {faceImagePreview ? (
                                <img src={faceImagePreview} alt="Face Preview" className="h-full w-full object-cover rounded-lg" />
                            ) : (
                                <div className="text-center text-text-secondary p-4">
                                    <CameraIcon className="w-12 h-12 mx-auto mb-2 transition-colors group-hover:text-primary" />
                                    <p className="text-sm">Bấm để chọn ảnh</p>
                                </div>
                            )}
                            {isProcessingImage && (
                                <div className="absolute inset-0 bg-background/80 flex flex-col items-center justify-center rounded-lg">
                                    <Spinner />
                                    <p className="mt-2 text-sm text-text-secondary">Đang tối ưu hóa...</p>
                                </div>
                            )}
                        </label>
                        <input
                            id="face-upload-input"
                            type="file"
                            accept="image/png, image/jpeg, image/webp"
                            className="hidden"
                            onChange={handleImageUpload}
                            disabled={isProcessingImage}
                        />
                    </div>
                    {/* Style & Prompt */}
                     <div>
                        <label htmlFor="style-select" className="block text-sm font-medium text-text-secondary mb-2">2. Chọn phong cách ({STYLE_OPTIONS.length})</label>
                        <select
                            id="style-select"
                            value={selectedStyle}
                            onChange={(e) => setSelectedStyle(e.target.value)}
                            className="w-full bg-background border border-border rounded-md p-3 text-text focus:ring-2 focus:ring-primary focus:border-primary transition"
                        >
                            {STYLE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="prompt-input" className="block text-sm font-medium text-text-secondary mb-2">Hoặc nhập mô tả riêng (tùy chọn)</label>
                        <textarea
                            id="prompt-input"
                            rows={4}
                            value={customPrompt}
                            onChange={(e) => setCustomPrompt(e.target.value)}
                            placeholder="Ví dụ: Doanh nhân nam mặc double-breasted suit màu trắng..."
                            className="w-full bg-background border border-border rounded-md p-3 text-text focus:ring-2 focus:ring-primary focus:border-primary transition resize-y"
                        ></textarea>
                         <p className="text-xs text-text-secondary mt-1">Mô tả này sẽ được ưu tiên hơn.</p>
                    </div>
                    {/* Options & Accessories */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         <div>
                            <label htmlFor="aspect-select" className="block text-sm font-medium text-text-secondary mb-2">3. Tỉ lệ khung hình</label>
                            <select
                                id="aspect-select"
                                value={aspectRatio}
                                onChange={(e) => setAspectRatio(e.target.value)}
                                className="w-full bg-background border border-border rounded-md p-3 text-text focus:ring-2 focus:ring-primary focus:border-primary transition"
                            >
                                {ASPECT_RATIO_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="res-select" className="block text-sm font-medium text-text-secondary mb-2">Độ phân giải</label>
                            <select
                                id="res-select"
                                defaultValue="8K"
                                disabled
                                className="w-full bg-background border border-border rounded-md p-3 text-text focus:ring-2 focus:ring-primary focus:border-primary transition disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {RESOLUTION_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                            </select>
                        </div>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-text-secondary mb-3">4. Chọn phụ kiện (tùy chọn)</label>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                            {ACCESSORY_OPTIONS.map(opt => (
                                <label key={opt} className="flex items-center space-x-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        value={opt}
                                        checked={selectedAccessories.includes(opt)}
                                        onChange={handleAccessoryChange}
                                        className="h-5 w-5 rounded bg-background border-border text-primary focus:ring-primary transition"
                                    />
                                    <span className="text-text text-sm">{opt}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                    {/* Generate Button */}
                    <div>
                        <button
                            onClick={handleGenerateClick}
                            disabled={isLoading || isProcessingImage || !faceImageBase64}
                            className="w-full bg-primary text-background font-bold py-3 px-6 rounded-lg shadow-lg transform hover:scale-105 transition-all duration-300 ease-in-out disabled:bg-gray-600 disabled:cursor-not-allowed disabled:scale-100"
                        >
                            {isLoading ? 'Đang xử lý...' : 'Tạo ảnh 8K'}
                        </button>
                         {error && <p className="text-red-400 mt-4 text-sm text-center">{error}</p>}
                    </div>
                </div>
            </div>

            {/* --- Column 2: Result Panel --- */}
            <div className="lg:col-span-3">
                 {(isLoading || generatedImage) ? (
                    <div className="bg-surface rounded-lg shadow-xl p-6 sm:p-8 h-full">
                        <h2 className="text-2xl font-bold text-center text-primary mb-6">Kết quả</h2>
                        <div className="flex flex-col items-center justify-center gap-6 h-full">
                            {isLoading && (
                                <div className="flex flex-col items-center justify-center w-full h-full min-h-[50vh] bg-background rounded-lg">
                                   <Spinner />
                                   <p className="mt-4 text-text-secondary">AI đang sáng tạo, vui lòng chờ...</p>
                                </div>
                            )}
                            {generatedImage && !isLoading && (
                                <>
                                    <div className="w-full">
                                         <img src={generatedImage} alt="Generated Portrait" className="rounded-lg shadow-2xl w-full" />
                                    </div>
                                     <div className="flex items-center gap-4 mt-4">
                                         <button
                                            onClick={handleDownloadClick}
                                            className="bg-primary text-background font-bold py-2 px-5 rounded-md hover:bg-primary-hover transition-colors"
                                         >
                                             Tải ảnh về
                                         </button>
                                          <button
                                            onClick={handleResetClick}
                                            className="bg-border text-text font-bold py-2 px-5 rounded-md hover:bg-gray-600 transition-colors"
                                         >
                                             Làm ảnh mới
                                         </button>
                                     </div>
                                </>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center justify-center bg-surface/50 rounded-lg h-full min-h-[50vh] border-2 border-dashed border-border">
                        <div className="text-center text-text-secondary p-8">
                            <p className="text-lg">Hình ảnh của bạn sẽ xuất hiện ở đây</p>
                            <p className="text-sm">Hãy tải ảnh lên và chọn phong cách để bắt đầu.</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
      </main>
    </div>
  );
}

export default App;