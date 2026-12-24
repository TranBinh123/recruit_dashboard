import { getCurrentUser } from '../../../lib/auth';
import { canSync } from '../../../lib/rbac';
import { runSync } from '../../../lib/syncRun';

export const dynamic = 'force-dynamic';

export async function POST() {
  const user = await getCurrentUser();
  if (!user || !canSync(user)) {
    return Response.json({ error: 'Không có quyền đồng bộ' }, { status: 403 });
  }
  try {
    const result = await runSync(user.email);
    return Response.json(result);
  } catch (e) {
    // Không trả chi tiết lỗi nội bộ ra ngoài. Ghi ra log server để kiểm tra.
    console.error('sync failed', e);
    return Response.json({ error: 'Đồng bộ thất bại. Xem log server để biết chi tiết.' }, { status: 500 });
  }
}
