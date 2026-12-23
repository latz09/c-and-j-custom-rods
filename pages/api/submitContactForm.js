// /pages/api/submitContactForm.js
import { Resend } from 'resend';
import { sanityClient } from '@/utils/cms/sanityConnection';
import { fetchSeoSettings } from '@/utils/cms/fetchSeoSettings';
import { clientConfig } from '@/utils/email-configuration/client-config/clientConfig';
import ClientNotificationEmail from '@/emails/ClientNotificationEmail';
import AutoResponseEmail from '@/emails/AutoResponseEmail';

const resend = new Resend(process.env.RESEND_API_KEY);

export default async function handler(req, res) {
	if (req.method !== 'POST') {
		res.setHeader('Allow', ['POST']);
		return res.status(405).end(`Method ${req.method} Not Allowed`);
	}

	// Live name/phone/email from the same Sanity doc the rest of the site
	// uses. clientConfig's own values are the fallback if seoSettings
	// hasn't been filled out yet.
	const seo = await fetchSeoSettings();
	const branding = {
		...clientConfig.branding,
		name: seo?.siteName ?? clientConfig.branding.name,
		logoUrl: seo?.emailLogo ?? clientConfig.branding.logoUrl,
		contactInfo: {
			...clientConfig.branding.contactInfo,
			phone: seo?.phone ?? clientConfig.branding.contactInfo.phone,
			email: seo?.email ?? clientConfig.branding.contactInfo.email,
		},
	};

	const requiredFields = clientConfig.formFields.filter((f) => f.required);
	const missingFields = requiredFields.filter((f) => !req.body[f.name]);

	if (missingFields.length > 0) {
		return res.status(400).json({
			success: false,
			message: `Missing required fields: ${missingFields.map((f) => f.label).join(', ')}`,
		});
	}

	const formData = {};
	clientConfig.formFields.forEach((field) => {
		formData[field.name] = req.body[field.name] || 'Not provided';
	});

	const timestamp = new Intl.DateTimeFormat('en-US', {
		timeZone: 'America/Chicago', // adjust per client if they're outside Central time
		year: 'numeric',
		month: 'long',
		day: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
		hour12: true,
	}).format(new Date());

	// Always notify the business owner. Reply-To is the lead's own address,
	// so hitting "Reply" in their inbox goes straight to the person who submitted.
	const notificationPromise = sendEmail('notification email', {
		from: `${branding.name} Website <forms@mail.latzwebdesign.com>`,
		to: process.env.CLIENT_EMAIL,
		replyTo: formData.email,
		subject: clientConfig.messaging.clientEmailSubject(formData.name),
		react: (
			<ClientNotificationEmail
				branding={branding}
				fields={clientConfig.formFields}
				formData={formData}
				messaging={clientConfig.messaging}
				timestamp={timestamp}
			/>
		),
	});

	// Auto-response to the lead is a paid add-on: only send if the client's paid for it.
	// A failure here is logged but never fails the submission.
	const autoResponsePromise = clientConfig.features?.autoResponseEmail
		? sendEmail('auto-response email', {
				from: `${branding.name} <forms@mail.latzwebdesign.com>`,
				to: formData.email,
				replyTo: branding.contactInfo.email,
				subject: clientConfig.messaging.autoResponseSubject(formData.name),
				react: (
					<AutoResponseEmail
						branding={branding}
						fields={clientConfig.formFields}
						formData={formData}
						messaging={clientConfig.messaging}
						timestamp={timestamp}
					/>
				),
			})
		: Promise.resolve(true);

	let sanityResult = null;
	try {
		sanityResult = await sanityClient.create({
			_type: 'contactForm', // Make sure this matches your Sanity schema
			...formData,
			sentAt: new Date().toISOString(),
		});
	} catch (sanityError) {
		logFailure('Sanity save', sanityError);
	}

	const [notificationSent] = await Promise.all([notificationPromise, autoResponsePromise]);

	// C&J never got the lead: tell the visitor so they can call or retry.
	// No message, so the form shows its existing fallback error text.
	// A saved Sanity doc is kept either way.
	if (!notificationSent) {
		return res.status(502).json({ success: false });
	}

	return res.status(200).json({
		success: true,
		message: sanityResult
			? 'Form submitted successfully'
			: 'Form submitted successfully, but encountered an error storing data.',
		data: sanityResult,
	});
}

// Resend's send() usually returns { data, error } instead of throwing, so both
// paths count as a failure. Resolves true when the email was accepted.
async function sendEmail(label, payload) {
	try {
		const result = await resend.emails.send(payload);
		if (result?.error) {
			logFailure(label, result.error);
			return false;
		}
		return true;
	} catch (error) {
		logFailure(label, error);
		return false;
	}
}

// Name, message and status only. Never the error object or form data, which
// can hold the visitor's name, email or message.
function logFailure(label, error) {
	console.error(`[contact form] ${label} failed`, {
		name: error?.name,
		message: error?.message,
		status: error?.statusCode ?? error?.status,
	});
}
