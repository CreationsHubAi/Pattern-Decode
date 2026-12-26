import { Link } from 'react-router-dom';
import TopBar from '@/components/shell/TopBar';

export default function PageNotFound() {
    return (
        <div className="min-h-screen">
            <TopBar />
            <main className="mx-auto max-w-md px-6 pt-24 text-center">
                <div className="text-7xl font-light text-muted-foreground/50">404</div>
                <h1 className="mt-4 text-2xl font-semibold">That page does not exist</h1>
                <p className="mt-2 leading-relaxed text-muted-foreground">The address may be wrong, or the topic may have been removed.</p>
                <Link to="/" className="btn mt-8">Back to all topics</Link>
            </main>
        </div>
    );
}
