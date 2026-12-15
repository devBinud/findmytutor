import { useEffect, useState } from 'react';
import { subscribeVerifiedTutors, subscribeTutor, subscribeTutorSlotHolds } from './db';

// Live list of verified tutors for public pages.
export function useVerifiedTutors() {
  const [state, setState] = useState({ tutors: [], loading: true, error: null });
  useEffect(() => subscribeVerifiedTutors(
    (tutors) => setState({ tutors, loading: false, error: null }),
    (error) => {
      console.warn('Could not load tutors:', error);
      setState({ tutors: [], loading: false, error });
    }
  ), []);
  return state;
}

// Live single tutor profile; tutor === null once loaded means it does not exist.
export function useTutor(tutorId) {
  // Keyed by id so switching tutors never shows the previous tutor's data.
  const [state, setState] = useState({ id: null, tutor: null, error: null });
  useEffect(() => {
    if (!tutorId) return undefined;
    return subscribeTutor(
      tutorId,
      (tutor) => setState({ id: tutorId, tutor, error: null }),
      (error) => setState({ id: tutorId, tutor: null, error })
    );
  }, [tutorId]);
  const loading = Boolean(tutorId) && state.id !== tutorId;
  return { tutor: loading ? null : state.tutor, loading, error: loading ? null : state.error };
}

// Live list of a tutor's taken demo times (public slot holds).
export function useSlotHolds(tutorId) {
  const [state, setState] = useState({ id: null, holds: [] });
  useEffect(() => {
    if (!tutorId) return undefined;
    return subscribeTutorSlotHolds(
      tutorId,
      (holds) => setState({ id: tutorId, holds }),
      (error) => {
        console.warn('Could not load booked times:', error);
        setState({ id: tutorId, holds: [] });
      }
    );
  }, [tutorId]);
  return { holds: state.id === tutorId ? state.holds : [], loading: Boolean(tutorId) && state.id !== tutorId };
}
