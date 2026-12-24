// Đọc tab Data từ Google Sheet bằng service account (chỉ đọc).
// Credential chỉ nằm trên server, lấy từ biến môi trường.
import { GoogleAuth } from 'google-auth-library';
import { DATA_TAB } from './sheetMapping';

export async function fetchDataSheet(): Promise<unknown[][]> {
  const json = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  const sheetId = process.env.SHEET_ID;
  if (!json || !sheetId) throw new Error('Chưa cấu hình GOOGLE_SERVICE_ACCOUNT_JSON hoặc SHEET_ID');

  const auth = new GoogleAuth({
    credentials: JSON.parse(json),
    scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
  });
  const client = await auth.getClient();
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(DATA_TAB)}`;
  // UNFORMATTED_VALUE + SERIAL_NUMBER: ngày về dạng số serial, parseDate đã xử lý.
  const res = await client.request<{ values?: unknown[][] }>({
    url,
    params: { valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'SERIAL_NUMBER' },
  });
  return res.data.values ?? [];
}
