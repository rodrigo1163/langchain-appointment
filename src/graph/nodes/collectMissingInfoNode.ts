import { AppointmentService } from '../../services/appointmentService.ts';
import type { GraphState } from '../graph.ts';


export function collectMissingInfoNode(appointmentService: AppointmentService) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log(`❌ Cancelling appointment...`);

    try {
      if (!state.professionalId || !state.datetime || !state.patientName) {
        const missingFields = [];
        if (!state.professionalId) missingFields.push('professionalId');
        if (!state.datetime) missingFields.push('datetime');
        if (!state.patientName) missingFields.push('patientName');

        return {
          ...state,
          actionSuccess: false,
          missingFields,
          actionError: `Missing required fields: ${missingFields.join(', ')}`
        }
      }

      return {
        ...state,
        actionSuccess: true,
      };
    } catch (error) {
      console.log(`❌ Cancellation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return {
        ...state,
        actionSuccess: false,
        actionError: error instanceof Error ? error.message : 'Missing information check failed',
      };
    }
  };
}
