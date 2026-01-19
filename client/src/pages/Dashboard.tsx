import { Layout } from "@/components/Layout";
import { useCheckIn, useMonthlyStats } from "@/hooks/use-attendance";
import { useUser } from "@/hooks/use-auth";
import { 
  Card, CardContent, CardHeader, CardTitle, CardDescription 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip 
} from "recharts";
import { CheckCircle2, Calendar as CalendarIcon, Target, Clock, AlertCircle, Loader2, Plus } from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";

export default function Dashboard() {
  const { user } = useUser();
  const { data: stats, isLoading } = useMonthlyStats();
  const checkInMutation = useCheckIn();
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleCheckIn = () => {
    checkInMutation.mutate(undefined);
  };

  const handlePastCheckIn = () => {
    if (!selectedDate) return;
    
    checkInMutation.mutate({ 
      date: format(selectedDate, "yyyy-MM-dd") 
    }, {
      onSuccess: () => {
        setIsDialogOpen(false);
        toast({
          title: "Success",
          description: "Past check-in added successfully.",
        });
      }
    });
  };

  const chartData = stats ? [
    { name: 'Completed', value: stats.current, color: 'hsl(var(--primary))' },
    { name: 'Remaining', value: stats.remaining, color: 'hsl(var(--secondary))' },
  ] : [];

  const today = format(new Date(), "EEEE, MMMM do, yyyy");

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground mt-1">{today}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-2 animate-pulse" />
              Online
            </span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Main Action Card */}
          <Card className="col-span-1 md:col-span-2 lg:col-span-2 bg-gradient-to-br from-primary to-blue-600 text-primary-foreground border-none shadow-xl shadow-primary/20">
            <CardContent className="p-8 flex flex-col justify-between h-full">
              <div className="space-y-2">
                <h2 className="text-2xl font-bold">Welcome back, {user?.name?.split(' ')[0]}!</h2>
                <p className="text-primary-foreground/80 max-w-md">
                  You're doing great this month. Don't forget to mark your attendance for today.
                </p>
              </div>
              
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Button 
                  size="lg" 
                  onClick={handleCheckIn}
                  disabled={checkInMutation.isPending}
                  className="bg-white text-primary hover:bg-white/90 font-semibold shadow-lg border-0 h-14 px-8 rounded-xl text-lg"
                >
                  {checkInMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="mr-2 h-5 w-5" />
                      Check In Now
                    </>
                  )}
                </Button>

                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="lg"
                      className="bg-primary/20 hover:bg-primary/30 text-white border-primary/30 h-14 px-6 rounded-xl"
                    >
                      <Plus className="mr-2 h-5 w-5" />
                      Add Past Day
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>Add Past Check-in</DialogTitle>
                      <DialogDescription>
                        Missed a day? Select a past date to mark your attendance.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="flex justify-center py-4">
                      <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={setSelectedDate}
                        disabled={(date) => date > new Date()}
                        initialFocus
                      />
                    </div>
                    <DialogFooter>
                      <Button 
                        onClick={handlePastCheckIn} 
                        disabled={!selectedDate || checkInMutation.isPending}
                        className="w-full"
                      >
                        {checkInMutation.isPending ? "Adding..." : "Confirm Check-in"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                {checkInMutation.isError && (
                  <div className="flex items-center gap-2 text-red-200 bg-red-900/20 px-4 py-2 rounded-lg w-full md:w-auto">
                    <AlertCircle className="h-4 w-4" />
                    <span className="text-sm font-medium">{checkInMutation.error?.message}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Progress Card */}
          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle>Monthly Goal</CardTitle>
              <CardDescription>Target: {stats?.target || 0} days</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="h-[200px] flex items-center justify-center">
                  <Skeleton className="h-40 w-40 rounded-full" />
                </div>
              ) : (
                <div className="h-[200px] relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                        stroke="none"
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          borderRadius: '12px', 
                          border: 'none', 
                          boxShadow: '0 4px 12px rgba(0,0,0,0.1)' 
                        }} 
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                    <span className="text-3xl font-bold">{stats?.progressPercentage}%</span>
                    <span className="text-xs text-muted-foreground font-medium">COMPLETED</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Secondary Stats */}
        <div className="grid gap-6 md:grid-cols-3">
          <StatCard
            title="Present Days"
            value={stats?.current}
            icon={CalendarIcon}
            loading={isLoading}
            description="This month"
          />
          <StatCard
            title="Remaining"
            value={stats?.remaining}
            icon={Target}
            loading={isLoading}
            description="To reach target"
          />
          <StatCard
            title="Status"
            value={stats?.compliance}
            icon={Clock}
            loading={isLoading}
            description="Monthly compliance"
            className={stats?.compliance === 'Completed' ? "text-green-600" : "text-amber-600"}
          />
        </div>
      </div>
    </Layout>
  );
}

function StatCard({ title, value, icon: Icon, loading, description, className }: any) {
  return (
    <Card className="border-border/50 shadow-sm hover:shadow-md transition-shadow">
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-16 mb-1" />
        ) : (
          <div className={cn("text-2xl font-bold", className)}>{value}</div>
        )}
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}

import { cn } from "@/lib/utils";
