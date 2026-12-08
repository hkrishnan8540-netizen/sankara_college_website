import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const applicantName = String(body.applicantName || '').trim()
    const email = String(body.email || '').trim()
    const phone = String(body.phone || '').trim()
    const rawLevel = String(body.programLevel || '').trim().toUpperCase()
    const programLevel = rawLevel === 'PG' ? 'PG' : 'UG'
    const rawGender = String(body.gender || '').trim().toLowerCase()
    const gender =
      rawGender === 'male' || rawGender === 'female' || rawGender === 'other'
        ? (rawGender as 'male' | 'female' | 'other')
        : undefined
    const courseApplied = String(body.courseApplied || '').trim()

    if (!applicantName || !email || !phone || !courseApplied) {
      return NextResponse.json(
        { ok: false, error: 'Please complete all mandatory fields (Name, Email, Phone, Course).' },
        { status: 400 },
      )
    }

    const payload = await getPayload({ config })
    const rand = Math.floor(1000 + Math.random() * 9000)
    const applicationNumber = `SSASC-2026-${rand}`

    const doc = await payload.create({
      collection: 'admission-applications',
      data: {
        applicationNumber,
        applicantName,
        email,
        phone,
        dateOfBirth: String(body.dateOfBirth || ''),
        gender,
        programLevel,
        courseApplied,
        lastQualifyingExam: String(body.lastQualifyingExam || ''),
        marksPercentage: String(body.marksPercentage || ''),
        guardianName: String(body.guardianName || ''),
        guardianPhone: String(body.guardianPhone || ''),
        address: String(body.address || ''),
        status: 'pending',
      },
    })

    return NextResponse.json({
      ok: true,
      id: doc.id,
      applicationNumber: doc.applicationNumber,
    })
  } catch (err) {
    console.error('Admission portal submission failed:', err)
    return NextResponse.json(
      { ok: false, error: 'Failed to submit application. Please try again.' },
      { status: 500 },
    )
  }
}
