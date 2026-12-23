import { demoStore } from '@/lib/demoStore';
import Staff from './Staff';

/** The staff list with the tour's own in-memory records. Its own file, so the other stops do not load the store. */
export default function DemoStaff() {
  return <Staff store={demoStore()} />;
}
