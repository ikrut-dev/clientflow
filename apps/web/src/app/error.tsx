'use client';
import { ErrorState } from '@/components/ui/states';
const ErrorPage = ({ reset }: { reset: () => void }) => <ErrorState retry={reset} />;
export default ErrorPage;
