'use client';

import { startTransition, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import './globals.css';

// Last-resort error page, used only when the root layout itself fails (app/layout.js: the Sanity
// SEO settings read, or the nav's Sanity read). It replaces the whole document, so it has its own
// html and body, and it must never fetch from Shopify or Sanity: those may be what failed.
// No nav, footer or cart here. Page-level failures use app/error.js instead.
export default function GlobalError({ error, reset }) {
	const router = useRouter();

	useEffect(() => {
		console.error(error);
	}, [error]);

	const retry = () => {
		startTransition(() => {
			router.refresh();
			reset();
		});
	};

	return (
		<html lang='en'>
			<head>
				<title>Something went wrong | C &amp; J Custom Rods</title>
			</head>
			<body className='min-h-screen'>
				<main className='section-x-padding py-5 flex flex-col items-center text-center'>
					<p className='text-paragraph font-[600]'>C &amp; J Custom Rods</p>
					<h1 className='h1-as-h2 mt-1.25 max-w-[48rem] text-balance'>Something went wrong</h1>
					<p className='text-paragraph-lg mt-1.25 max-w-[44rem] text-balance'>
						We couldn&apos;t load the site right now. Please try again in a moment.
					</p>
					<div className='mt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-1'>
						<button
							type='button'
							onClick={retry}
							className='text-button inline-flex items-center justify-center rounded-sm transition-all duration-500 py-0.75 px-1.25 bg-primary text-light hover:bg-dark'
						>
							Try again
						</button>
						<Link
							href='/'
							className='text-button inline-flex items-center justify-center rounded-sm transition-all duration-500 py-0.75 px-1.25 border border-dark text-dark hover:bg-dark hover:text-light'
						>
							Go to the home page
						</Link>
					</div>
				</main>
			</body>
		</html>
	);
}
