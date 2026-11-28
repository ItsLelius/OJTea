import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, Wordmark } from '../components/ui';
export default function NotFound() {
  useEffect(()=>{document.title="Page not found | OJTea";},[]);
  return <main className="flex min-h-screen items-center justify-center p-4"><Card className="max-w-md text-center oj-content-stack"><Wordmark/><h1>Page not found</h1><p className="secondary-text">This page does not exist or is not available to your account.</p><Link to="/" className="oj-button oj-button-primary">Return to workspace</Link></Card></main>;
}
