import { PageHeading } from '@/components/PageHeading';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';

export default function NotFound() {
  return (
    <Sheet>
      <PageHeading>We could not find that page</PageHeading>
      <p className="mb-6">Check the address, or go back to the start.</p>
      <Button to="/">Go to the start</Button>
    </Sheet>
  );
}
