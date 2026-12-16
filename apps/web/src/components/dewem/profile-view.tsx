'use client';

import {
  Badge,
  DemoNotice,
  EmptyState,
  PageHeader,
  Panel,
} from '@/components/dewem/primitives';
import {
  currentCoachId,
  currentMemberId,
  getCoach,
  getMember,
  members,
  coaches,
} from '@/lib/demo/people';
import { plans } from '@/lib/demo/platform';
import { formatDate, formatNumber } from '@/lib/format';
import type { WorkspaceArea } from '@/lib/demo/navigation';
import { useI18n } from '@/lib/demo/session';
import { localize } from '@/lib/i18n';

interface ProfileField {
  label: string;
  value: string;
}

interface ProfileData {
  name: string;
  email: string;
  initials: string;
  status: string;
  fields: ProfileField[];
  bio?: string;
  approach?: string;
}

export function ProfileView({ area }: { area: WorkspaceArea }) {
  const { t, lang } = useI18n();
  const profile = getProfileData(area, t, lang);

  if (!profile) return <EmptyState title={t.common.empty} />;

  return (
    <div className="grid gap-6">
      <PageHeader
        title={t.nav.profile}
        description={t.profilePage.description}
      />
      <DemoNotice />

      <Panel>
        <div className="flex flex-wrap items-center gap-4">
          <div
            aria-hidden="true"
            className="bg-primary/10 text-primary flex size-16 items-center justify-center rounded-full text-lg font-semibold"
          >
            {profile.initials}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-semibold">{profile.name}</h2>
            <p className="text-muted-foreground mt-1 text-sm">
              {profile.email}
            </p>
          </div>
          <Badge tone="success">{profile.status}</Badge>
        </div>

        <dl className="border-border mt-6 grid gap-4 border-t pt-5 sm:grid-cols-2 lg:grid-cols-3">
          {profile.fields.map((field) => (
            <div key={field.label} className="grid gap-1">
              <dt className="text-muted-foreground text-sm">{field.label}</dt>
              <dd className="font-medium">{field.value}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      {(profile.bio || profile.approach) && (
        <div className="grid gap-4 md:grid-cols-2">
          {profile.bio && (
            <Panel title={t.profilePage.about}>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {profile.bio}
              </p>
            </Panel>
          )}
          {profile.approach && (
            <Panel title={t.profilePage.approach}>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {profile.approach}
              </p>
            </Panel>
          )}
        </div>
      )}
    </div>
  );
}

function getProfileData(
  area: WorkspaceArea,
  t: ReturnType<typeof useI18n>['t'],
  lang: 'en' | 'fr',
): ProfileData | null {
  if (area === 'member') {
    const member = getMember(currentMemberId);
    if (!member) return null;

    const plan = plans.find((item) => item.id === member.plan);
    const coach = member.coachId ? getCoach(member.coachId) : undefined;

    return {
      name: member.name,
      email: member.email,
      initials: member.initials,
      status: t.admin.status[member.status],
      fields: [
        { label: t.profilePage.role, value: t.roles.member },
        {
          label: t.profilePage.memberSince,
          value: formatDate(member.joined, lang),
        },
        { label: t.profilePage.age, value: `${member.age}` },
        {
          label: t.profilePage.goal,
          value: t.member.onboarding.goals[member.goal],
        },
        {
          label: t.profilePage.membership,
          value: plan ? localize(plan.name, lang) : member.plan,
        },
        {
          label: t.profilePage.coach,
          value: coach?.name ?? t.member.coach.noCoach,
        },
        {
          label: t.profilePage.height,
          value: `${formatNumber(member.heightCm, lang)} ${t.common.units.cm}`,
        },
        {
          label: t.profilePage.weight,
          value: `${formatNumber(member.weightKg, lang)} ${t.common.units.kg}`,
        },
      ],
    };
  }

  if (area === 'coach') {
    const coach = getCoach(currentCoachId);
    if (!coach) return null;

    const coachingType = {
      remote: t.profilePage.remote,
      hybrid: t.profilePage.hybrid,
      in_person: t.profilePage.inPerson,
    }[coach.coachingType];

    return {
      name: coach.name,
      email: coach.email,
      initials: coach.initials,
      status: t.admin.status[coach.status],
      fields: [
        { label: t.profilePage.role, value: t.roles.coach },
        { label: t.profilePage.coachingType, value: coachingType },
        {
          label: t.profilePage.yearsExperience,
          value: `${coach.experienceYears}`,
        },
        {
          label: t.profilePage.specialties,
          value: coach.specialties
            .map((item) => localize(item, lang))
            .join(', '),
        },
        {
          label: t.profilePage.assignedMembers,
          value: `${coach.memberIds.length}`,
        },
      ],
      bio: localize(coach.bio, lang),
      approach: localize(coach.approach, lang),
    };
  }

  return {
    name: 'Admin Demo',
    email: 'admin@dewem.example',
    initials: 'AD',
    status: t.admin.status.active,
    fields: [
      { label: t.profilePage.role, value: t.roles.admin },
      { label: t.profilePage.adminMembers, value: `${members.length}` },
      {
        label: t.profilePage.approvedCoaches,
        value: `${coaches.filter((coach) => coach.status === 'approved').length}`,
      },
    ],
  };
}
