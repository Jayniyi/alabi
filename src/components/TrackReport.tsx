import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Search, Clock, CheckCircle, AlertCircle, Car, Calendar, MapPin, Phone, Mail } from "lucide-react";

interface Report {
  id: string;
  tracking_id: string;
  name: string;
  email: string;
  phone_number: string;
  car_name: string;
  car_color: string;
  plate_number: string;
  car_image_url?: string;
  parking_location: string;
  stolen_date: string;
  additional_info?: string;
  status: 'pending' | 'processing' | 'resolved';
  created_at: string;
  updated_at: string;
}

interface StatusHistory {
  id: string;
  status: 'pending' | 'processing' | 'resolved';
  notes?: string;
  created_at: string;
}

export function TrackReport() {
  const [trackingId, setTrackingId] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [statusHistory, setStatusHistory] = useState<StatusHistory[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4" />;
      case 'processing':
        return <AlertCircle className="h-4 w-4" />;
      case 'resolved':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-warning/10 text-warning border-warning/20';
      case 'processing':
        return 'bg-primary/10 text-primary border-primary/20';
      case 'resolved':
        return 'bg-success/10 text-success border-success/20';
      default:
        return 'bg-muted/10 text-muted-foreground border-muted/20';
    }
  };

  const handleSearch = async () => {
    if (!trackingId.trim()) {
      toast({
        title: "Please enter a tracking ID",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    
    try {
      // Fetch report details
      const { data: reportData, error: reportError } = await supabase
        .from('reports')
        .select('*')
        .eq('tracking_id', trackingId.toUpperCase())
        .single();

      if (reportError || !reportData) {
        toast({
          title: "Report not found",
          description: "Please check your tracking ID and try again.",
          variant: "destructive",
        });
        setReport(null);
        setStatusHistory([]);
        return;
      }

      // Fetch status history
      const { data: historyData, error: historyError } = await supabase
        .from('report_status_history')
        .select('*')
        .eq('report_id', reportData.id)
        .order('created_at', { ascending: false });

      // If no status history exists, create an initial entry
      if (!historyData || historyData.length === 0) {
        const { error: insertError } = await supabase
          .from('report_status_history')
          .insert({
            report_id: reportData.id,
            status: reportData.status,
            notes: 'Initial report submission'
          });

        if (!insertError) {
          // Fetch the history again after inserting
          const { data: newHistoryData } = await supabase
            .from('report_status_history')
            .select('*')
            .eq('report_id', reportData.id)
            .order('created_at', { ascending: false });
          
          setStatusHistory(newHistoryData || []);
        } else {
          setStatusHistory([]);
        }
      } else {
        setStatusHistory(historyData);
      }

      setReport(reportData);

      toast({
        title: "Report found!",
        description: "Displaying report details and status history.",
      });

    } catch (error) {
      console.error('Error fetching report:', error);
      toast({
        title: "Search failed",
        description: "There was an error searching for your report.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search Section */}
      <div className="flex space-x-2">
        <Input
          placeholder="Enter your tracking ID (e.g., A1B2C3D4)"
          value={trackingId}
          onChange={(e) => setTrackingId(e.target.value)}
          className="uppercase"
          onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
        />
        <Button onClick={handleSearch} disabled={isLoading}>
          <Search className="h-4 w-4 mr-2" />
          {isLoading ? "Searching..." : "Track"}
        </Button>
      </div>

      {/* Report Details */}
      {report && (
        <div className="space-y-6">
          {/* Status Overview */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center space-x-2">
                  <Car className="h-5 w-5" />
                  <span>Report Status</span>
                </CardTitle>
                <Badge className={getStatusColor(report.status)}>
                  {getStatusIcon(report.status)}
                  <span className="ml-1 capitalize">{report.status}</span>
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Tracking ID</p>
                  <p className="font-mono text-lg">{report.tracking_id}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Submitted</p>
                  <p>{new Date(report.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Vehicle Information */}
          <Card>
            <CardHeader>
              <CardTitle>Vehicle Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Vehicle</p>
                    <p>{report.car_name}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Color</p>
                    <p>{report.car_color}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">License Plate</p>
                    <p className="font-mono">{report.plate_number}</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-start space-x-2">
                    <MapPin className="h-4 w-4 mt-1 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Last Known Location</p>
                      <p>{report.parking_location}</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-2">
                    <Calendar className="h-4 w-4 mt-1 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Date Reported Stolen</p>
                      <p>{new Date(report.stolen_date).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>
              </div>
              
              {report.car_image_url && (
                <div className="mt-6">
                  <p className="text-sm font-medium text-muted-foreground mb-2">Vehicle Image</p>
                  <img 
                    src={report.car_image_url} 
                    alt="Stolen vehicle" 
                    className="max-w-sm rounded-lg border"
                  />
                </div>
              )}

              {report.additional_info && (
                <div className="mt-4">
                  <p className="text-sm font-medium text-muted-foreground">Additional Information</p>
                  <p className="mt-1">{report.additional_info}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center space-x-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Email</p>
                    <p>{report.email}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Phone</p>
                    <p>{report.phone_number}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Status History */}
          {statusHistory.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Status History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {statusHistory.map((status) => (
                    <div key={status.id} className="flex items-start space-x-3 pb-4 border-b last:border-b-0">
                      <div className={`p-2 rounded-full ${getStatusColor(status.status)}`}>
                        {getStatusIcon(status.status)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline" className={getStatusColor(status.status)}>
                            {status.status.charAt(0).toUpperCase() + status.status.slice(1)}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {new Date(status.created_at).toLocaleString()}
                          </span>
                        </div>
                        {status.notes && (
                          <p className="text-sm mt-1">{status.notes}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}