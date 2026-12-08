import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const inquiryType =
      body.inquiryType === 'grievance' || body.inquiryType === 'fee-payment'
        ? body.inquiryType
        : 'contact'
    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim()
    const phone = String(body.phone || '').trim()

    if (!name) {
      return NextResponse.json(
        { ok: false, error: 'Please provide your name.' },
        { status: 400 },
      )
    }
    if (inquiryType === 'contact' && (!email || !phone)) {
      return NextResponse.json(
        { ok: false, error: 'Name, Email, and Phone are required.' },
        { status: 400 },
      )
    }

    const payload = await getPayload({ config })
    const doc = await payload.create({
      collection: 'contact-inquiries',
      data: {
        inquiryType,
        name,
        email: email || undefined,
        phone: phone || '',
        address: String(body.address || ''),
        subjectOrRegNo: String(body.subjectOrRegNo || ''),
        feeSummary: String(body.feeSummary || ''),
        message: String(body.message || ''),
        status: 'new',
      },
    })

    return NextResponse.json({
      ok: true,
      id: doc.id,
      referenceCode: `REF-${doc.id}`,
    })
  } catch (err) {
    console.error('Portal inquiry submission failed:', err)
    return NextResponse.json(
      { ok: false, error: 'Failed to submit form. Please try again.' },
      { status: 500 },
    )
  }
}
