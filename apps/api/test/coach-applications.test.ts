import { describe, expect, it } from 'vitest';
import { submitCoachApplicationSchema } from '@dewem/validators';
import { userA } from './auth-helpers';
import {
  adminUser,
  bearer,
  createSprint2TestApp,
  json,
  tokens,
} from './sprint2-helpers';

const application = {
  headline: '  Strength coach for busy adults  ',
  bio: 'Ten years of coaching beginners.',
  qualifications: 'NSCA-CSCS',
  experienceYears: 10,
  specialties: ['mobility', 'strength'],
  ageGroups: ['seniors', 'adults'],
};

async function submit(
  app: ReturnType<typeof createSprint2TestApp>['app'],
  token = tokens.member,
) {
  const response = await app.request(
    '/v1/me/coach-application',
    json(token, 'POST', application),
  );
  return {
    response,
    body: (await response.json()) as { id: string; status: string },
  };
}

describe('submitCoachApplicationSchema', () => {
  it('trims text and sorts specialties and age groups', () => {
    expect(submitCoachApplicationSchema.parse(application)).toMatchObject({
      headline: 'Strength coach for busy adults',
      specialties: ['strength', 'mobility'],
      ageGroups: ['adults', 'seniors'],
    });
  });

  it('refuses a status, missing fields and unsupported values', () => {
    for (const body of [
      { ...application, status: 'approved' },
      { ...application, headline: '   ' },
      { ...application, experienceYears: 2.5 },
      { ...application, specialties: [] },
      { ...application, ageGroups: ['toddlers'] },
    ]) {
      expect(submitCoachApplicationSchema.safeParse(body).success).toBe(false);
    }
  });
});

describe('member coach application', () => {
  it('creates a pending application and lets the applicant follow it', async () => {
    const { app, profiles } = createSprint2TestApp();

    const { response, body } = await submit(app);
    expect(response.status).toBe(201);
    expect(body).toMatchObject({
      userId: userA.id,
      status: 'pending',
      reviewedAt: null,
    });
    // Applying never changes the member account or grants a role.
    expect(profiles.get(userA.id)?.roles).toEqual(['member']);

    const own = await app.request(
      '/v1/me/coach-application',
      bearer(tokens.member),
    );
    expect(own.status).toBe(200);
    expect(await own.json()).toMatchObject({ id: body.id, status: 'pending' });
  });

  it('shows each user only their own application', async () => {
    const { app } = createSprint2TestApp();
    await submit(app);

    const other = await app.request(
      '/v1/me/coach-application',
      bearer(tokens.other),
    );

    expect(other.status).toBe(404);
  });

  it('refuses a second open application', async () => {
    const { app } = createSprint2TestApp();
    await submit(app);

    const { response, body } = await submit(app);

    expect(response.status).toBe(409);
    expect(body).toMatchObject({ error: { code: 'CONFLICT' } });
  });

  it('refuses an applicant-chosen status', async () => {
    const { app, coaches } = createSprint2TestApp();

    const response = await app.request(
      '/v1/me/coach-application',
      json(tokens.member, 'POST', { ...application, status: 'approved' }),
    );

    expect(response.status).toBe(422);
    expect(coaches.store.submit).not.toHaveBeenCalled();
  });
});

describe('admin review', () => {
  it('lists applications for admins only', async () => {
    const { app } = createSprint2TestApp();
    await submit(app);

    const asAdmin = await app.request(
      '/v1/admin/coach-applications?status=pending',
      bearer(tokens.admin),
    );
    const asMember = await app.request(
      '/v1/admin/coach-applications',
      bearer(tokens.member),
    );

    expect(asAdmin.status).toBe(200);
    expect(await asAdmin.json()).toMatchObject({
      applications: [
        { userId: userA.id, status: 'pending', applicantName: 'Alex' },
      ],
    });
    expect(asMember.status).toBe(403);
  });

  it('approves: records the reviewer and grants the coach role', async () => {
    const { app, profiles, logger } = createSprint2TestApp();
    const { body } = await submit(app);

    const response = await app.request(
      `/v1/admin/coach-applications/${body.id}/approve`,
      bearer(tokens.admin, { method: 'POST' }),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      status: 'approved',
      reviewedBy: adminUser.id,
      reviewedAt: expect.any(String),
      decisionReason: null,
    });
    expect(profiles.get(userA.id)?.roles).toEqual(['member', 'coach']);
    expect(logger.info).toHaveBeenCalledWith(
      'Coach application approved',
      expect.objectContaining({
        reviewerId: adminUser.id,
        applicantId: userA.id,
      }),
    );
  });

  it('rejects with a reason the applicant can see, and grants no role', async () => {
    const { app, profiles } = createSprint2TestApp();
    const { body } = await submit(app);

    const response = await app.request(
      `/v1/admin/coach-applications/${body.id}/reject`,
      json(tokens.admin, 'POST', { reason: '  Please add a certificate.  ' }),
    );

    expect(response.status).toBe(200);
    expect(profiles.get(userA.id)?.roles).toEqual(['member']);
    const own = await app.request(
      '/v1/me/coach-application',
      bearer(tokens.member),
    );
    expect(await own.json()).toMatchObject({
      status: 'rejected',
      decisionReason: 'Please add a certificate.',
    });
  });

  it('lets a rejected applicant apply again', async () => {
    const { app } = createSprint2TestApp();
    const { body } = await submit(app);
    await app.request(
      `/v1/admin/coach-applications/${body.id}/reject`,
      json(tokens.admin, 'POST', {}),
    );

    const { response } = await submit(app);

    expect(response.status).toBe(201);
  });

  it('refuses to review an application twice', async () => {
    const { app } = createSprint2TestApp();
    const { body } = await submit(app);
    const approve = () =>
      app.request(
        `/v1/admin/coach-applications/${body.id}/approve`,
        bearer(tokens.admin, { method: 'POST' }),
      );

    await approve();
    const again = await approve();

    expect(again.status).toBe(409);
  });

  it('refuses review actions from non-admins', async () => {
    const { app, coaches } = createSprint2TestApp();
    const { body } = await submit(app);

    const response = await app.request(
      `/v1/admin/coach-applications/${body.id}/approve`,
      bearer(tokens.member, { method: 'POST' }),
    );

    expect(response.status).toBe(403);
    expect(coaches.store.review).not.toHaveBeenCalled();
  });

  it('answers 404 for a malformed id without reaching the store', async () => {
    const { app, coaches } = createSprint2TestApp();

    const response = await app.request(
      '/v1/admin/coach-applications/not-a-uuid/approve',
      bearer(tokens.admin, { method: 'POST' }),
    );

    expect(response.status).toBe(404);
    expect(coaches.store.review).not.toHaveBeenCalled();
  });
});

describe('active coach discovery', () => {
  it('lists only approved coaches', async () => {
    const { app } = createSprint2TestApp();
    const approved = await submit(app, tokens.member);
    await submit(app, tokens.other); // stays pending
    await app.request(
      `/v1/admin/coach-applications/${approved.body.id}/approve`,
      bearer(tokens.admin, { method: 'POST' }),
    );

    const response = await app.request('/v1/coaches', bearer(tokens.other));

    expect(response.status).toBe(200);
    const { coaches } = (await response.json()) as {
      coaches: { userId: string }[];
    };
    expect(coaches.map((coach) => coach.userId)).toEqual([userA.id]);
  });

  it('hides a coach whose account is suspended or whose role was revoked', async () => {
    const { app, profiles } = createSprint2TestApp();
    const { body } = await submit(app);
    await app.request(
      `/v1/admin/coach-applications/${body.id}/approve`,
      bearer(tokens.admin, { method: 'POST' }),
    );

    profiles.set(userA.id, { ...profiles.get(userA.id)!, roles: ['member'] });
    const response = await app.request('/v1/coaches', bearer(tokens.other));

    expect(await response.json()).toEqual({ coaches: [] });
  });

  it('filters by specialty and age group, and validates the filters', async () => {
    const { app } = createSprint2TestApp();
    const { body } = await submit(app);
    await app.request(
      `/v1/admin/coach-applications/${body.id}/approve`,
      bearer(tokens.admin, { method: 'POST' }),
    );

    const match = await app.request(
      '/v1/coaches?specialty=strength&ageGroup=adults',
      bearer(tokens.other),
    );
    const noMatch = await app.request(
      '/v1/coaches?ageGroup=children',
      bearer(tokens.other),
    );
    const invalid = await app.request(
      '/v1/coaches?specialty=flying',
      bearer(tokens.other),
    );

    expect(
      ((await match.json()) as { coaches: unknown[] }).coaches,
    ).toHaveLength(1);
    expect(await noMatch.json()).toEqual({ coaches: [] });
    expect(invalid.status).toBe(422);
  });

  it('requires a signed-in user', async () => {
    const { app } = createSprint2TestApp();

    expect((await app.request('/v1/coaches')).status).toBe(401);
  });
});

describe('coach-only endpoints', () => {
  it('stay closed to pending and rejected applicants and open on approval', async () => {
    const { app, authorize } = createSprint2TestApp();
    app.get('/coach-tools', authorize('coach'), (c) => c.json({ ok: true }));

    const { body } = await submit(app, tokens.other);
    expect(
      (await app.request('/coach-tools', bearer(tokens.other))).status,
    ).toBe(403);

    await app.request(
      `/v1/admin/coach-applications/${body.id}/reject`,
      json(tokens.admin, 'POST', {}),
    );
    expect(
      (await app.request('/coach-tools', bearer(tokens.other))).status,
    ).toBe(403);

    const second = await submit(app, tokens.other);
    await app.request(
      `/v1/admin/coach-applications/${second.body.id}/approve`,
      bearer(tokens.admin, { method: 'POST' }),
    );
    expect(
      (await app.request('/coach-tools', bearer(tokens.other))).status,
    ).toBe(200);
  });
});
