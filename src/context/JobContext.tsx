import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { Job, Application, Payment } from '@/types';
import { jobApi, applicationApi, paymentApi } from '@/lib/api';

interface JobContextType {
  jobs: Job[];
  applications: Application[];
  payments: Payment[];
  addJob: (job: Omit<Job, 'id' | 'createdAt'>) => void;
  updateJob: (jobId: string, updates: Partial<Job>) => void;
  applyToJob: (application: Omit<Application, 'id' | 'appliedAt'>) => void;
  updateApplication: (applicationId: string, status: 'pending' | 'accepted' | 'rejected') => void;
  getJobsByProvider: (providerId: string) => Job[];
  getJobsByWorker: (workerId: string) => Job[];
  getApplicationsByJob: (jobId: string) => Application[];
  getApplicationsByWorker: (workerId: string) => Application[];
}

const JobContext = createContext<JobContextType | undefined>(undefined);

export function JobProvider({ children }: { children: React.ReactNode }) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch data from database on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const jobsData = await jobApi.list();
        setJobs(jobsData || []);
        // we intentionally do not pre‑load applications/payments because those
        // are normally fetched on demand (e.g. when viewing a job or worker)
      } catch (error) {
        console.error('Error fetching jobs:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const addJob = useCallback(async (jobData: Omit<Job, 'id' | 'createdAt'>) => {
    try {
      const job = await jobApi.create(jobData);
      setJobs(prev => [job, ...prev]);
    } catch (error) {
      console.error('Error adding job:', error);
    }
  }, []);

  const updateJob = useCallback(async (jobId: string, updates: Partial<Job>) => {
    try {
      const job = await jobApi.update(jobId, updates);
      setJobs(prev => prev.map(j => (j.id === jobId ? job : j)));
    } catch (error) {
      console.error('Error updating job:', error);
    }
  }, []);

  const applyToJob = useCallback(async (applicationData: Omit<Application, 'id' | 'appliedAt'>) => {
    try {
      const app = await applicationApi.create(applicationData);
      setApplications(prev => [app, ...prev]);
    } catch (error) {
      console.error('Error applying to job:', error);
    }
  }, []);

  const updateApplication = useCallback(async (applicationId: string, status: 'pending' | 'accepted' | 'rejected') => {
    try {
      const updated = await applicationApi.updateStatus(applicationId, status);

      setApplications(prev => prev.map(app =>
        app.id === applicationId ? { ...app, status } : app
      ));

      if (status === 'accepted') {
        const application = applications.find(app => app.id === applicationId);
        if (application) {
          await updateJob(application.jobId, {
            status: 'in-progress',
            workerId: application.workerId,
            workerName: application.workerName
          });
        }
      }
    } catch (error) {
      console.error('Error updating application:', error);
    }
  }, [applications, updateJob]);

  const getJobsByProvider = useCallback((providerId: string) => {
    return jobs.filter(job => job.providerId === providerId);
  }, [jobs]);

  const getJobsByWorker = useCallback((workerId: string) => {
    return jobs.filter(job => job.workerId === workerId);
  }, [jobs]);

  const getApplicationsByJob = useCallback((jobId: string) => {
    return applications.filter(app => app.jobId === jobId);
  }, [applications]);

  const getApplicationsByWorker = useCallback((workerId: string) => {
    return applications.filter(app => app.workerId === workerId);
  }, [applications]);

  return (
    <JobContext.Provider
      value={{
        jobs,
        applications,
        payments,
        addJob,
        updateJob,
        applyToJob,
        updateApplication,
        getJobsByProvider,
        getJobsByWorker,
        getApplicationsByJob,
        getApplicationsByWorker,
      }}
    >
      {children}
    </JobContext.Provider>
  );
}

export function useJob() {
  const context = useContext(JobContext);
  if (context === undefined) {
    throw new Error('useJob must be used within a JobProvider');
  }
  return context;
}
