import {calculateDisplayedStageTimes, calculatePlannedStageTimes} from "./stageUtils.ts";
import {type Action, emptyStageTimes, type MeetingState} from "./MeetingContext.types.ts";
import {timeDiffInMins} from "../../utils/timeUtils.ts";

const resetState = (state: MeetingState): MeetingState => {
    return calculatePlannedStageTimes({
        ...state,
        stageTimes: state.stages.map(() => emptyStageTimes()),
        meetingStatus: 'not_started',
        currentStageIndex: -1
    });
}

export const reducer = (state: MeetingState, action: Action): MeetingState => {

    const now = new Date();

    switch (action.type) {
        case 'SET_START_TIME': {
            return resetState({
                ...state,
                startTime: action.payload
            })
        }

        case 'SET_END_TIME':
            return resetState({
                ...state,
                endTime: action.payload,
            })

        case 'ADD_STAGE': {
            return resetState({
                ...state,
                stages: [...state.stages, action.payload],
            })
        }

        case 'UPDATE_STAGE': {
            const updatedStages = [...state.stages];
            updatedStages[action.payload.index] = {
                ...updatedStages[action.payload.index],
                durationMins: action.payload.durationMins,
                ...(action.payload.name !== undefined && {name: action.payload.name})
            };

            return resetState({
                ...state,
                stages: updatedStages
            })
        }

        case 'REMOVE_STAGE':
            return resetState({
                ...state,
                stages: state.stages.filter((_, index) => index !== action.payload),
            })

        case 'MARK_STAGE_COMPLETED': {
            const newStageTimes = [...state.stageTimes];
            const currentStageTimes = newStageTimes[state.currentStageIndex] ?? emptyStageTimes();
            newStageTimes[state.currentStageIndex] = {
                ...currentStageTimes,
                actualEndTime: now,
                actualDurationMins: timeDiffInMins(now, currentStageTimes.actualStartTime ?? now)
            };

            const newCurrentStageIndex = action.payload + 1;

            if (newCurrentStageIndex < state.stages.length) {
                // Update stageTimes for the next stage
                const nextStageTimes = newStageTimes[newCurrentStageIndex] ?? emptyStageTimes();
                newStageTimes[newCurrentStageIndex] = {...nextStageTimes, actualStartTime: now};
            }

            return calculateDisplayedStageTimes({
                ...state,
                stageTimes: newStageTimes,
                currentStageIndex: newCurrentStageIndex,
                meetingStatus: newCurrentStageIndex >= state.stages.length ? 'completed' : 'in_progress'
            })
        }

        case 'START_MEETING': {
            const updatedStages = [...state.stages];
            const newStageTimes = [...state.stageTimes];
            newStageTimes[0] = {
                ...(newStageTimes[0] ?? emptyStageTimes()),
                actualStartTime: now
            };

            return calculateDisplayedStageTimes({
                ...state,
                meetingStatus: 'in_progress',
                lastUpdateTime: now,
                currentStageIndex: 0,
                stages: updatedStages,
                stageTimes: newStageTimes
            })
        }

        case 'UPDATE_STAGES_DISPLAYED_TIMES':
            return calculateDisplayedStageTimes(state);

        case 'RESET_STATE':
            return calculateDisplayedStageTimes(
                resetState({
                    ...action.payload,
                }));

        default:
            return state
    }
};