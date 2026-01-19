import { Layout } from "@/components/Layout";
import { useHistory } from "@/hooks/use-attendance";
import { 
  Card, CardContent, CardHeader, CardTitle, CardDescription 
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { format, parseISO } from "date-fns";
import { CheckCircle2, Monitor, Smartphone, Edit3 } from "lucide-react";
import { motion } from "framer-motion";

export default function HistoryPage() {
  const { data, isLoading } = useHistory();

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Attendance History</h1>
          <p className="text-muted-foreground mt-1">Review your past check-in logs.</p>
        </div>

        <Card className="border-border/50 shadow-sm">
          <CardHeader>
            <CardTitle>Log Entries</CardTitle>
            <CardDescription>
              A complete list of your attendance records.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-4">
                    <Skeleton className="h-12 w-full" />
                  </div>
                ))}
              </div>
            ) : data?.history && data.history.length > 0 ? (
              <div className="rounded-md border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Source</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.history.map((record, i) => (
                      <motion.tr
                        key={record.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="hover:bg-muted/30 transition-colors"
                      >
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                            <span className="font-medium text-green-700 bg-green-50 px-2 py-0.5 rounded-full text-xs">Present</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">
                          {format(parseISO(record.date), "MMMM do, yyyy")}
                        </TableCell>
                        <TableCell className="font-mono text-muted-foreground">
                          {record.time}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            {record.source === "WEB" ? (
                              <Monitor className="h-4 w-4" />
                            ) : record.source === "MANUAL" ? (
                              <Edit3 className="h-4 w-4" />
                            ) : (
                              <Smartphone className="h-4 w-4" />
                            )}
                            <span className="text-sm">{record.source}</span>
                          </div>
                        </TableCell>
                      </motion.tr>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                No attendance records found. Start checking in!
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
