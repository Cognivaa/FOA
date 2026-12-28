const prisma = require('../config/prisma');

/**
 * Calculates progress based on mode
 * @param {string} mode - 'MANUAL' | 'AUTOMATIC' | 'HYBRID'
 * @param {number} manualProgress
 * @param {number} calculatedProgress
 * @param {number} manualWeightRatio - e.g. 0.30
 * @param {number} autoWeightRatio - e.g. 0.70
 * @returns {number} final progress (0 - 100)
 */
const computeFinalProgress = (
  mode,
  manualProgress = 0,
  calculatedProgress = 0,
  manualWeightRatio = 0.3,
  autoWeightRatio = 0.7
) => {
  if (mode === 'MANUAL') {
    return Number(manualProgress);
  }
  if (mode === 'AUTOMATIC') {
    return Number(calculatedProgress);
  }
  // HYBRID
  const hybrid =
    Number(manualProgress) * manualWeightRatio +
    Number(calculatedProgress) * autoWeightRatio;
  return Math.min(100, Math.max(0, Math.round(hybrid * 100) / 100));
};

/**
 * Recalculates progress upwards through the task hierarchy:
 * Subtask -> Parent Task -> Job -> Phase -> Project
 */
const recalculateTaskHierarchy = async (taskId, organizationId) => {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: {
      id: true,
      parentTaskId: true,
      jobId: true,
      phaseId: true,
      projectId: true,
    },
  });

  if (!task) return;

  // 1. If this task has a parent task, recalculate parent task progress
  if (task.parentTaskId) {
    const siblingSubtasks = await prisma.task.findMany({
      where: { parentTaskId: task.parentTaskId },
      select: { finalProgress: true },
    });

    if (siblingSubtasks.length > 0) {
      const sum = siblingSubtasks.reduce(
        (acc, st) => acc + Number(st.finalProgress || 0),
        0
      );
      const calculatedProgress = sum / siblingSubtasks.length;

      const parent = await prisma.task.findUnique({
        where: { id: task.parentTaskId },
        select: { progressMode: true, manualProgress: true },
      });

      const finalProgress = computeFinalProgress(
        parent.progressMode,
        parent.manualProgress,
        calculatedProgress
      );

      await prisma.task.update({
        where: { id: task.parentTaskId },
        data: {
          calculatedProgress,
          finalProgress,
        },
      });

      // Recurse for higher level parent tasks if any
      await recalculateTaskHierarchy(task.parentTaskId, organizationId);
      return;
    }
  }

  // 2. If this task belongs to a Job, recalculate Job progress
  if (task.jobId) {
    const jobTasks = await prisma.task.findMany({
      where: { jobId: task.jobId, taskLevel: 'TASK' },
      select: { finalProgress: true },
    });

    if (jobTasks.length > 0) {
      const sum = jobTasks.reduce((acc, t) => acc + Number(t.finalProgress || 0), 0);
      const calculatedProgress = sum / jobTasks.length;

      const job = await prisma.job.findUnique({
        where: { id: task.jobId },
        select: { progressMode: true, manualProgress: true, phaseId: true, projectId: true },
      });

      if (job) {
        const finalProgress = computeFinalProgress(
          job.progressMode,
          job.manualProgress,
          calculatedProgress
        );

        await prisma.job.update({
          where: { id: task.jobId },
          data: { calculatedProgress, finalProgress },
        });

        // 3. Recalculate Phase progress if phaseId exists
        if (job.phaseId) {
          const phaseJobs = await prisma.job.findMany({
            where: { phaseId: job.phaseId },
            select: { finalProgress: true },
          });

          if (phaseJobs.length > 0) {
            const pSum = phaseJobs.reduce((acc, j) => acc + Number(j.finalProgress || 0), 0);
            const pCalc = pSum / phaseJobs.length;

            const phase = await prisma.projectPhase.findUnique({
              where: { id: job.phaseId },
              select: { progressMode: true, manualProgress: true, projectId: true },
            });

            if (phase) {
              const pFinal = computeFinalProgress(
                phase.progressMode,
                phase.manualProgress,
                pCalc
              );

              await prisma.projectPhase.update({
                where: { id: job.phaseId },
                data: { calculatedProgress: pCalc, finalProgress: pFinal },
              });
            }
          }
        }

        // 4. Recalculate Project progress
        if (job.projectId) {
          await recalculateProjectProgress(job.projectId);
        }
      }
    }
  }
};

/**
 * Recalculates Project progress from its phases or jobs
 */
const recalculateProjectProgress = async (projectId) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { progressMode: true, manualProgress: true },
  });

  if (!project) return;

  // Check if project has phases
  const phases = await prisma.projectPhase.findMany({
    where: { projectId },
    select: { finalProgress: true },
  });

  let calculatedProgress = 0;

  if (phases.length > 0) {
    const sum = phases.reduce((acc, p) => acc + Number(p.finalProgress || 0), 0);
    calculatedProgress = sum / phases.length;
  } else {
    // If no phases, calculate directly from jobs
    const jobs = await prisma.job.findMany({
      where: { projectId },
      select: { finalProgress: true },
    });
    if (jobs.length > 0) {
      const sum = jobs.reduce((acc, j) => acc + Number(j.finalProgress || 0), 0);
      calculatedProgress = sum / jobs.length;
    }
  }

  const finalProgress = computeFinalProgress(
    project.progressMode,
    project.manualProgress,
    calculatedProgress
  );

  await prisma.project.update({
    where: { id: projectId },
    data: { calculatedProgress, finalProgress },
  });
};

module.exports = {
  computeFinalProgress,
  recalculateTaskHierarchy,
  recalculateProjectProgress,
};

