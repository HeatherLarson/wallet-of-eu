import { useState, useCallback } from 'react';
import QRCode from 'qrcode';

export function useQRCodeGenerator() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateQRCode = useCallback(async (text: string): Promise<string> => {
    if (!text || !text.trim()) {
      setError('Cannot generate QR code from empty content');
      return '';
    }

    setIsGenerating(true);
    setError(null);

    try {
      const qrCodeUrl = await QRCode.toDataURL(text, {
        width: 256,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
        errorCorrectionLevel: 'M',
      });
      
      setIsGenerating(false);
      return qrCodeUrl;
    } catch (err) {
      const errorMessage = 'Failed to generate QR code';
      console.error(errorMessage, err);
      setError(errorMessage);
      setIsGenerating(false);
      return '';
    }
  }, []);

  return {
    generateQRCode,
    isGenerating,
    error,
  };
}
