import RequestsPage from './RequestsPage';
import { useApi } from '../../hooks';
import { money, onDay } from '../../format';
import { currentUser } from '../../campusApi';
import { TUTORIAL_GROUPS } from './courses';

// Group-change requests: students ask, administration decides
export function GroupChanges() {
  return (
    <RequestsPage
      title="Group changes"
      subtitle="Ask to move to another tutorial group (T1 to T10) in one of your courses."
      formTitle="Request a group change"
      endpoint="/group-changes"
      reviewerName="student affairs (administration)"
      initial={{ courseName: '', currentGroup: 'T1', requestedGroup: 'T2', reason: '' }}
      fields={[
        { name: 'courseName', label: 'Course', placeholder: 'Database', max: 100 },
        { name: 'currentGroup', label: 'Current tutorial group', type: 'select', options: TUTORIAL_GROUPS },
        { name: 'requestedGroup', label: 'Tutorial group you want', type: 'select', options: TUTORIAL_GROUPS },
        { name: 'reason', label: 'Reason', type: 'textarea', placeholder: 'e.g. it clashes with my lab in another course' },
      ]}
      describe={(r) => ({
        heading: `${r.courseName}: ${r.currentGroup} → ${r.requestedGroup}`,
        text: r.reason,
      })}
    />
  );
}

// Financial requests: students ask, administration (finance) decides
export function FinancialRequests() {
  return (
    <RequestsPage
      title="Financial requests"
      subtitle="Installment plans, refunds, scholarships and fee waivers."
      formTitle="New financial request"
      endpoint="/financial-requests"
      reviewerName="the finance office (administration)"
      initial={{ kind: 'Installment plan', amount: '', reason: '' }}
      toBody={(f) => ({ ...f, amount: Number(f.amount) })}
      fields={[
        { name: 'kind', label: 'Type', type: 'select', options: ['Installment plan', 'Refund', 'Scholarship', 'Fee waiver', 'Other'] },
        { name: 'amount', label: 'Amount (EGP)', type: 'number', min: 0, step: 'any' },
        { name: 'reason', label: 'Reason', type: 'textarea', max: 1500 },
      ]}
      describe={(r) => ({ heading: `${r.kind} · ${money(r.amount)}`, text: r.reason })}
    />
  );
}

// Thesis proposals and internship registrations: students propose, lecturers decide
export function ThesisInternship() {
  return (
    <RequestsPage
      title="Thesis & internships"
      subtitle="Propose your bachelor thesis or register an internship."
      formTitle="New proposal"
      endpoint="/thesis-internship"
      reviewerName="a lecturer"
      initial={{ kind: 'Thesis', title: '', organisation: '', supervisor: '', startDate: '', endDate: '', details: '' }}
      fields={[
        { name: 'kind', label: 'Type', type: 'select', options: ['Thesis', 'Internship'] },
        { name: 'title', label: 'Thesis topic or internship role', max: 200 },
        { name: 'organisation', label: 'Company', showIf: (f) => f.kind === 'Internship', max: 120 },
        { name: 'organisation', label: 'Department (optional)', showIf: (f) => f.kind === 'Thesis', required: false, max: 120 },
        { name: 'supervisor', label: 'Supervisor', max: 100 },
        { name: 'startDate', label: 'Start date', type: 'date' },
        { name: 'endDate', label: 'End date', type: 'date' },
        { name: 'details', label: 'Details', type: 'textarea', max: 3000, placeholder: 'Abstract, or what you will do in the internship' },
      ]}
      describe={(r) => ({
        heading: `${r.kind}: ${r.title}`,
        text: r.details,
        details: [['Organisation', r.organisation], ['Supervisor', r.supervisor], ['Dates', `${onDay(r.startDate)} – ${onDay(r.endDate)}`]],
      })}
    />
  );
}

// Remark requests: a student picks one of their grades; the lecturer who gave it decides
export function RemarkRequests() {
  const isStudent = currentUser().role === 'student';
  // Students choose from their own grades (read-only use of the grades API)
  const grades = useApi(isStudent ? '/grades' : '/auth/me');
  const options = isStudent
    ? (grades.data ?? []).map((g) => ({ value: g._id, label: `${g.courseName} (${g.semester}) · ${g.gradeValue} / ${g.maxGrade}` }))
    : [];

  return (
    <RequestsPage
      title="Remarking"
      subtitle="Ask the lecturer to look at one of your grades again."
      formTitle="Request a remark"
      endpoint="/remark-requests"
      reviewerName="the lecturer who gave the grade"
      initial={{ grade: '', reason: '' }}
      fields={[
        { name: 'grade', label: 'Grade', type: 'select', placeholder: options.length ? 'Choose a grade' : 'You have no grades yet', options },
        { name: 'reason', label: 'What should be checked?', type: 'textarea', placeholder: 'e.g. question 3 was marked wrong' },
      ]}
      describe={(r) => ({
        heading: `${r.courseName} (${r.semester}) · ${r.gradeShown}`,
        text: r.reason,
      })}
    />
  );
}
