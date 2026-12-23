import {emptyStageTimes, type MeetingState, type StageTimesType} from "./MeetingContext.types.ts";

export const calculatePlannedStageTimes = (state: MeetingState): MeetingState => {
    if (state.startTime === null || state.stages.length < 1) return state

    const newPlannedEndTimes: Array<Date> = new Array<Date>(state.stages.length);
    const newStageTimes: Array<StageTimesType> = new Array<StageTimesType>(state.stages.length);

    newStageTimes[0] = {
        ...(state.stageTimes[0] ?? emptyStageTimes()),
        plannedStartTime: state.startTime,
        displayedStartTime: state.startTime
    };
    let plannedStartTime = new Date(state.startTime.getTime() + state.stages[0].durationMins * 60_000);
    newPlannedEndTimes[0] = plannedStartTime;

    for (let i = 1; i < state.stages.length; i++) {
        newStageTimes[i] = {
            ...(state.stageTimes[i] ?? emptyStageTimes()),
            plannedStartTime: plannedStartTime,
            displayedStartTime: plannedStartTime
        };
        plannedStartTime = new Date(plannedStartTime.getTime() + state.stages[i].durationMins * 60_000);
        newPlannedEndTimes[i] = plannedStartTime;
    }

    return {
        ...state,
        stageTimes: newStageTimes,
        plannedEndTimes: newPlannedEndTimes,
        bufferPlannedLength: state.endTime ? (state.endTime.getTime() - newPlannedEndTimes.at(-1)!.getTime()) / 1000 : null
    }
}

const dateMax = (dates: Array<Date>): Date => {

    let res: Date = dates[0];
    for (let i = 1; i < dates.length; i++) {
        if (res < dates[i]) {
            res = dates[i];
        }
    }
    return res;
}

export function calculateDisplayedStageTimes(state: MeetingState): MeetingState {

    if (state.startTime === null || state.stages.length < 1) {
        return state;
    }

    const now = new Date();

    let calculatedStartTime: Date = dateMax([state.startTime, now]);

    const newStageTimes: Array<StageTimesType> = new Array<StageTimesType>(state.stages.length);

    for (let i = 0; i < state.stages.length; i++) {
        const stageTimes = state.stageTimes[i] ?? emptyStageTimes();

        if (i < state.currentStageIndex) {
            // Before current
            newStageTimes[i] = {...stageTimes, displayedStartTime: stageTimes.actualStartTime};
            calculatedStartTime = stageTimes.actualEndTime ?? calculatedStartTime;
        } else if (i === state.currentStageIndex) {
            // Current
            newStageTimes[i] = {...stageTimes, displayedStartTime: stageTimes.actualStartTime};
            calculatedStartTime = dateMax([
                new Date((stageTimes.actualStartTime ?? now).getTime() + state.stages[i].durationMins * 60_000),
                now
            ]);
        } else {
            // After current
            const plannedStartTime = stageTimes.plannedStartTime;
            const displayedStartTime = plannedStartTime ? dateMax([calculatedStartTime, plannedStartTime]) : calculatedStartTime;
            newStageTimes[i] = {...stageTimes, displayedStartTime: displayedStartTime};
            calculatedStartTime = new Date(displayedStartTime.getTime() + state.stages[i].durationMins * 60_000);
        }
    }

    return {
        ...state,
        stageTimes: newStageTimes,
        bufferLength: state.endTime ? (state.endTime.getTime() - calculatedStartTime.getTime()) / 1000 : null
    }
}

