import ButtonLink from '@/components/ui/ButtonLink';

// Series page with no available rods. The custom-build link goes to this series' builder only
// when its builderStatus is live; otherwise (comingSoon, hidden, unset) to the main builder page,
// so it never points at a builder that 404s.
export function customBuildLink({ slug, name, builderStatus }) {
	return builderStatus === 'live'
		? { href: `/shop/custom/${slug}`, label: `Build a custom ${name}` }
		: { href: '/shop/custom', label: 'Build a custom rod' };
}

export default function SeriesEmptyState({ series }) {
	const cta = customBuildLink(series);

	return (
		<div className='py-2.5 lg:py-3.5 flex flex-col items-start gap-1.25'>
			<p className='text-paragraph-lg'>None available right now, check back soon.</p>
			<ButtonLink
				href={cta.href}
				variant='primary-on-light'
				event={`Series empty state - ${series.slug} - Custom build`}
			>
				{cta.label}
			</ButtonLink>
		</div>
	);
}
