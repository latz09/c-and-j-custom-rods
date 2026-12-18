import ButtonLink from '@/components/ui/ButtonLink';
import SanityImage from '@/components/ui/SanityImage';

// On small screens the photo is cropped taller than its ratio, so keep the subject (right third) in frame.
const PHOTO_POSITION = '72% center';
// Fallback ratio if the asset URL doesn't carry dimensions.
const PHOTO_FALLBACK_RATIO = 2.6;

// Sanity asset URLs end in -<w>x<h>.<ext>, so the ratio comes without a query change.
const getAspectRatio = (image) => {
	const match = image?.asset?.url?.match(/-(\d+)x(\d+)\.\w+$/);
	return match ? Number(match[1]) / Number(match[2]) : PHOTO_FALLBACK_RATIO;
};

// Text on top, photo as a band at the bottom at its natural ratio (lg+),
// with a blurred copy of the photo behind everything so the top picks up the sky colors.
const Hero = ({ data }) => {
	const {
		headline,
		subheadline,
		backgroundImage,
		rodImage,
		ctaPrimary,
		ctaSecondary,
	} = data ? data : {};

	const hasImage = !!backgroundImage?.asset;

	return (
		<div
			className='relative -mt-[10svh] w-full overflow-hidden flex flex-col'
			style={{ '--hero-ar': getAspectRatio(backgroundImage) }}
		>
			{/* Blurred copy of the photo behind everything */}
			{hasImage && (
				<>
					<SanityImage
						image={backgroundImage}
						alt=''
						customSize={{ width: 96, quality: 50, format: 'webp', fit: 'max' }}
						fill
						sizes='96px'
						className='z-0 blur-3xl scale-125 opacity-70'
					/>
					{/* Light wash at the top for the navbar blend and dark headline */}
					<div className='absolute inset-x-0 top-0 z-0 h-[65%] bg-gradient-to-b from-light via-light/70 to-light/0' />
				</>
			)}

			<div className='section-x-padding relative z-20 w-full flex flex-col pt-[calc(10vh+2.5rem)] lg:pt-[calc(10vh+3.25rem)] pb-2.5 lg:pb-0'>
				{headline && <h1 className='md:max-w-[85rem]'>{headline}</h1>}
				{subheadline && (
					<p className='text-subheading mt-1.5 lg:mt-2.5 mb-2.5'>{subheadline}</p>
				)}
				<div className='flex flex-col items-start  lg:flex-row gap-1'>
					{ctaPrimary?.url && (
						<ButtonLink
							href={ctaPrimary.url}
							variant='primary-on-light'
							event='Hero Primary'
						>
							{ctaPrimary.label}
						</ButtonLink>
					)}
					{ctaSecondary?.url && (
						<ButtonLink
							href={ctaSecondary.url}
							variant='secondary-on-light'
							event='Hero Secondary'
						>
							{ctaSecondary.label}
						</ButtonLink>
					)}
				</div>

				{/* {rodImage?.asset && (
					<SanityImage
						image={rodImage}
						alt=''
						preset='heroForeground'
						priority
						objectFit='contain'
						sizes='(max-width: 768px) 70vw, 40vw'
						className='mt-1 -rotate-[40deg] w-[50%] bottom-[16rem] sm:bottom-[15rem] md:bottom-[15rem] lg:bottom-[16rem]  xl:bottom-[11rem] 2xl:-bottom-[4rem]   md:-translate-x-1.25 lg:w-[40%]  absolute'
					/>
				)} */}
			</div>

			{/* Photo band: fades in at the top, natural ratio on lg+, taller crop on small screens */}
			{hasImage && (
				<div className='relative z-10 w-full aspect-[4/3] sm:aspect-[16/9] lg:aspect-[var(--hero-ar)] lg:-mt-[6rem] [mask-image:linear-gradient(to_bottom,transparent,black_40%)]'>
					<SanityImage
						image={backgroundImage}
						alt=''
						preset='heroBackground'
						fill
						priority
						sizes='100vw'
						style={{ objectPosition: PHOTO_POSITION }}
					/>

					{/* Bottom darken strip */}
					<div className='absolute bottom-0 left-0 right-0 h-[5rem] lg:h-[10rem] bg-gradient-to-b from-dark/0 to-dark' />
				</div>
			)}
		</div>
	);
};

export default Hero;
