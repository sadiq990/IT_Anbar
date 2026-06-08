import QRCode from 'qrcode';

export async function generateQRCodeData(assetTag: string, serialNumber: string): Promise<string> {
  const data = JSON.stringify({ assetTag, serialNumber, system: 'Maven Inventory' });
  return QRCode.toDataURL(data, {
    width: 300,
    margin: 2,
    color: { dark: '#1e3a5f', light: '#ffffff' },
  });
}
