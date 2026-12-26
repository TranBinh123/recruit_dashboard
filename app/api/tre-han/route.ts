import { getCurrentUser } from '../../../lib/auth';
import { getSnapshot } from '../../../lib/store';
import { getAlertSettings } from '../../../lib/settings';
import { lateApi } from '../../../lib/late';
import { todayVN } from '../../../lib/candidate';
import { recordAudit } from '../../../lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const [snap, settings] = user ? await Promise.all([getSnapshot(), getAlertSettings()]) : [null, undefined];
    const { status, body } = lateApi(user, snap?.candidates ?? [], settings!, params, todayVN());
    if (user && status === 200) await recordAudit(user.email, 'view_list', `API trễ hạn ${JSON.stringify(params)}`);
    return Response.json(body, { status });
  } catch (e) {
    console.error('late stats failed', e);
    return Response.json({ error: 'Không tải được thống kê trễ hạn' }, { status: 500 });
  }
}
