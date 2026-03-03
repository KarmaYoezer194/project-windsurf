import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { RatingStars } from '@/components/ui/rating-stars';
import { RatingModal } from '@/components/rating/RatingModal';
import { jobApi, applicationApi } from '@/lib/api';
import { Job, Application } from '@/types';
import { useToast } from '@/hooks/use-toast';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  DollarSign,
  User,
  Briefcase,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Star,
  Eye,
  EyeOff,
  Trash2,
  Loader2,
} from 'lucide-react';

export default function JobDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [job, setJob] = useState<Job | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [hasRated, setHasRated] = useState(false);

  useEffect(() => {
    if (!id) return;
    
    const fetchData = async () => {
      try {
        const jobData = await jobApi.get(id);
        setJob(jobData);
        
        // Check if user has already applied
        if (user?.id) {
          const apps = await applicationApi.byJob(id);
          setApplications(apps);
        }
      } catch (error: any) {
        toast({
          title: 'Error',
          description: error.message || 'Failed to load job details',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, user?.id]);

  const hasApplied = applications.some(
    (a) => a.workerId === user?.id
  );

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!job) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center py-12">
          <h1 className="text-2xl font-bold text-foreground mb-2">Job Not Found</h1>
          <p className="text-muted-foreground mb-4">
            The job you're looking for doesn't exist.
          </p>
          <Button asChild>
            <Link to="/dashboard/jobs">Browse Jobs</Link>
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const statusConfig = {
    open: { label: 'Open', variant: 'default' as const, icon: Briefcase },
    'in-progress': { label: 'In Progress', variant: 'secondary' as const, icon: Clock },
    completed: { label: 'Completed', variant: 'outline' as const, icon: CheckCircle },
    cancelled: { label: 'Cancelled', variant: 'destructive' as const, icon: XCircle },
  };

  const status = statusConfig[job.status];
  const StatusIcon = status.icon;

  const handleApply = async () => {
    if (!user?.id || !id) return;
    
    setApplying(true);
    try {
      await applicationApi.create({
        jobId: id,
        workerId: user.id,
        status: 'pending'
      });
      
      // Refresh applications
      const apps = await applicationApi.byJob(id);
      setApplications(apps);
      
      toast({
        title: 'Application Submitted!',
        description: 'The job provider will review your application.',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit application.',
        variant: 'destructive',
      });
    } finally {
      setApplying(false);
    }
  };

  const handleRatingSubmit = (rating: number, comment: string) => {
    setHasRated(true);
    toast({
      title: 'Rating Submitted!',
      description: `You rated ${job.providerName} ${rating} stars.`,
    });
  };

  // Admin moderation actions
  const handleHideJob = () => {
    toast({
      title: 'Job Hidden',
      description: 'This job listing has been hidden from public view.',
    });
  };

  const handleRemoveJob = () => {
    toast({
      title: 'Job Removed',
      description: 'This job listing has been permanently removed.',
      variant: 'destructive',
    });
    navigate('/dashboard/jobs');
  };

  const handleApproveJob = () => {
    toast({
      title: 'Job Approved',
      description: 'This job listing has been approved and is now visible.',
    });
  };

  const isWorker = user?.role === 'worker';
  const isProvider = user?.role === 'provider';
  const isAdmin = user?.role === 'admin';
  const isOwnJob = job.providerId === user?.id;
  const canRate = job.status === 'completed' && 
    ((isWorker && job.workerId === user?.id) || (isProvider && isOwnJob)) && 
    !hasRated;

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Back Button */}
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>

        {/* Job Image */}
        <div className="relative rounded-xl overflow-hidden aspect-video bg-muted">
          {job.image ? (
            <img
              src={job.image}
              alt={job.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Briefcase className="h-16 w-16 text-muted-foreground" />
            </div>
          )}
          <Badge
            variant={status.variant}
            className="absolute top-4 right-4 gap-1.5 py-1.5 px-3"
          >
            <StatusIcon className="h-4 w-4" />
            {status.label}
          </Badge>
        </div>

        {/* Job Header */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <Badge variant="outline" className="mb-2">
                {job.category}
              </Badge>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground">
                {job.title}
              </h1>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-success">${job.payment}</p>
              <p className="text-sm text-muted-foreground">Payment</p>
            </div>
          </div>

          {/* Meta Info */}
          <div className="flex flex-wrap gap-4 text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4" />
              <span>{job.location}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              <span>Due: {new Date(job.deadline).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              <span>Posted: {new Date(job.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="md:col-span-2 space-y-6">
            {/* Description */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Job Description</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground leading-relaxed">
                  {job.description}
                </p>
              </CardContent>
            </Card>

            {/* Worker Actions */}
            {isWorker && job.status === 'open' && (
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="pt-6">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div>
                      <h3 className="font-semibold text-foreground">
                        Interested in this job?
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Apply now and the provider will review your application.
                      </p>
                    </div>
                    <Button
                      size="lg"
                      onClick={handleApply}
                      disabled={hasApplied || applying}
                      className="w-full sm:w-auto"
                    >
                      {applying ? 'Applying...' : hasApplied ? 'Already Applied' : 'Apply Now'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Rate Provider (for completed jobs) */}
            {canRate && isWorker && (
              <Card className="border-accent/20 bg-accent/5">
                <CardContent className="pt-6">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Star className="h-8 w-8 text-accent" />
                      <div>
                        <h3 className="font-semibold text-foreground">
                          Rate the Job Provider
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          Share your experience working with {job.providerName}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="accent"
                      onClick={() => setShowRatingModal(true)}
                    >
                      Rate Now
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Admin Moderation Controls */}
            {isAdmin && (
              <Card className="border-destructive/20">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-destructive" />
                    Admin Moderation
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    As an admin, you can moderate this job listing. Actions are logged for audit purposes.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      variant="outline"
                      onClick={handleApproveJob}
                      className="gap-2"
                    >
                      <CheckCircle className="h-4 w-4" />
                      Approve
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleHideJob}
                      className="gap-2"
                    >
                      <EyeOff className="h-4 w-4" />
                      Hide Listing
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={handleRemoveJob}
                      className="gap-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Job Provider Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Job Provider</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center">
                    <User className="h-6 w-6 text-secondary-foreground" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">
                      {job.providerName}
                    </p>
                    <p className="text-sm text-muted-foreground">Job Provider</p>
                  </div>
                </div>
                
                {/* Reputation Score */}
                {job.providerRating && (
                  <div className="pt-2 border-t border-border">
                    <p className="text-sm font-medium text-muted-foreground mb-2">
                      Reputation Score
                    </p>
                    <RatingStars
                      rating={job.providerRating}
                      totalRatings={45}
                      size="md"
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Job Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Category</span>
                  <span className="font-medium">{job.category}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Location</span>
                  <span className="font-medium">{job.location}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Payment</span>
                  <span className="font-medium text-success">${job.payment}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Deadline</span>
                  <span className="font-medium">
                    {new Date(job.deadline).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge variant={status.variant}>{status.label}</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Rating Modal */}
      <RatingModal
        open={showRatingModal}
        onOpenChange={setShowRatingModal}
        targetName={job.providerName}
        targetRole="provider"
        jobTitle={job.title}
        onSubmit={handleRatingSubmit}
      />
    </DashboardLayout>
  );
}
