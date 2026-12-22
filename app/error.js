'use client';

import { startTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import PageContainer from '@/components/animations/PageContainer';
import ButtonLink from '@/components/ui/ButtonLink';

// Branded error page for any page that fails to render, e.g. a Shopify outage or timeout
// (utils/shopify/shopifyFetch.js throws, so a failure never shows the sold page). The root layout
// (nav, footer, cart drawer) still shows around it. Failures in the root layout itself go to
// app/global-error.js. The raw error never reaches the customer; it goes to the console and the
// server logs.
// Try again: router.refresh() refetches the page from the server and reset() re-renders this
// segment, together in one transition so the page comes back once Shopify answers again.
export default function Error({ error, reset }) {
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
		<PageContainer>
			<section className='section-x-padding section-y-padding flex flex-col items-center text-center'>
				<h1 className='h1-as-h2 max-w-[48rem] text-balance'>Something went wrong</h1>
				<p className='text-paragraph-lg mt-1.25 lg:mt-1.5 max-w-[44rem] text-balance'>
					We couldn&apos;t load this page right now. Please try again in a moment.
				</p>
				{/* Same button layout as the 404 and sold pages. */}
				<div className='mt-2 lg:mt-2.5 w-full max-w-[22rem] sm:max-w-none sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-1'>
					<button
						type='button'
						onClick={retry}
						className='w-full sm:w-auto text-button inline-flex items-center justify-center rounded-sm transition-all duration-500 py-0.75 px-1.25 bg-primary text-light hover:bg-dark'
					>
						Try again
					</button>
					<ButtonLink href='/' variant='secondary-on-light' event='Error page - Home' className='w-full sm:w-auto'>
						Go to the home page
					</ButtonLink>
				</div>
			</section>
		</PageContainer>
	);
}
