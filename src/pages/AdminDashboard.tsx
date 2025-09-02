import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { 
  Shield, 
  LogOut, 
  Car, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Search,
  Eye,
  Calendar,
  MapPin,
  Phone,
  Mail,
  Image as ImageIcon
} from "lucide-react";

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

interface DashboardStats {
  total: number;
  pending: number;
  processing: number;
  resolved: number;
}
import Logo from "@/assets/logo.png";
const AdminDashboard = () => {
  const navigate = useNavigate();
  const [reports, setReports] = useState<Report[]>([]);
  const [filteredReports, setFilteredReports] = useState<Report[]>([]);
  const [stats, setStats] = useState<DashboardStats>({ total: 0, pending: 0, processing: 0, resolved: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    // Check admin authentication
    const adminAuth = localStorage.getItem('adminAuth');
    if (!adminAuth) {
      navigate('/admin');
      return;
    }

    fetchReports();
  }, [navigate]);

  useEffect(() => {
    // Filter reports based on search and status
    let filtered = reports;
    
    if (searchTerm) {
      filtered = filtered.filter(report => 
        report.tracking_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        report.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        report.car_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        report.plate_number.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (statusFilter !== "all") {
      filtered = filtered.filter(report => report.status === statusFilter);
    }
    
    setFilteredReports(filtered);
  }, [reports, searchTerm, statusFilter]);

  const fetchReports = async () => {
    try {
      const { data, error } = await supabase
        .from('reports')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setReports(data || []);
      
      // Calculate stats
      const total = data?.length || 0;
      const pending = data?.filter(r => r.status === 'pending').length || 0;
      const processing = data?.filter(r => r.status === 'processing').length || 0;
      const resolved = data?.filter(r => r.status === 'resolved').length || 0;
      
      setStats({ total, pending, processing, resolved });
    } catch (error) {
      console.error('Error fetching reports:', error);
      toast({
        title: "Error fetching reports",
        description: "Failed to load reports from database",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const updateReportStatus = async (reportId: string, newStatus: 'pending' | 'processing' | 'resolved') => {
    setStatusUpdatingId(reportId);
    try {
      // First update the local state for immediate UI feedback
      setReports(prevReports => 
        prevReports.map(report => 
          report.id === reportId 
            ? { ...report, status: newStatus, updated_at: new Date().toISOString() }
            : report
        )
      );

      // Update selected report if it's the one being updated
      if (selectedReport && selectedReport.id === reportId) {
        setSelectedReport(prev => prev ? { ...prev, status: newStatus } : null);
      }

      // Then update the database
      const { error } = await supabase
        .from('reports')
        .update({ status: newStatus })
        .eq('id', reportId);

      if (error) {
        // Show error details in toast for debugging
        toast({
          title: "Database update failed",
          description: error.message || "Unknown error",
          variant: "destructive",
        });
        console.error('Database update failed:', error);
        await fetchReports(); // Refresh from database
        throw error;
      }

      // Verify the update was successful by fetching the updated record
      const { data: updatedReport, error: fetchError } = await supabase
        .from('reports')
        .select('*')
        .eq('id', reportId)
        .single();

      if (fetchError) {
        console.error('Error verifying update:', fetchError);
        await fetchReports(); // Refresh all data
        return;
      }

      // Update local state with the verified data from database
      setReports(prevReports => 
        prevReports.map(report => 
          report.id === reportId ? updatedReport : report
        )
      );

      // Update selected report with verified data
      if (selectedReport && selectedReport.id === reportId) {
        setSelectedReport(updatedReport);
      }

      // Recalculate stats with current reports
      setReports(currentReports => {
        const updatedReports = currentReports.map(report => 
          report.id === reportId ? updatedReport : report
        );
        const total = updatedReports.length;
        const pending = updatedReports.filter(r => r.status === 'pending').length;
        const processing = updatedReports.filter(r => r.status === 'processing').length;
        const resolved = updatedReports.filter(r => r.status === 'resolved').length;
        setStats({ total, pending, processing, resolved });
        return updatedReports;
      });
      
      toast({
        title: "Status updated",
        description: `Report status changed to ${newStatus}`,
      });

    } catch (error: any) {
      // Show error details in toast for debugging
      toast({
        title: "Update failed",
        description: error?.message || "Failed to update report status",
        variant: "destructive",
      });
      console.error('Error updating status:', error);
      // Refresh data from database to ensure consistency
      await fetchReports();
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminAuth');
    localStorage.removeItem('adminUsername');
    navigate('/admin');
  };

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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Shield className="h-12 w-12 text-primary mx-auto mb-4 animate-pulse" />
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-white border-b shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
            <div className="flex items-center justify-center mb-4">
  <img 
    src={Logo} 
    alt="SecureReport Logo" 
    className="h-16 w-auto" // adjust size
  />
</div>

              <div>
                <h1 className="text-2xl font-bold">HALLMARK UNIVERSITY</h1>
                <p className="text-sm text-muted-foreground">Car Theft Report Management</p>
              </div>
            </div>
            <Button onClick={handleLogout} variant="outline">
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Reports</CardTitle>
              <Car className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <Clock className="h-4 w-4 text-warning" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-warning">{stats.pending}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Processing</CardTitle>
              <AlertCircle className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{stats.processing}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Resolved</CardTitle>
              <CheckCircle className="h-4 w-4 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-success">{stats.resolved}</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Reports Management</CardTitle>
            <CardDescription>
              View and manage all car theft reports
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by tracking ID, name, car, or plate..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="processing">Processing</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Reports Table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tracking ID</TableHead>
                  <TableHead>Reporter</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReports.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell className="font-mono">{report.tracking_id}</TableCell>
                    <TableCell>{report.name}</TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{report.car_name}</p>
                        <p className="text-sm text-muted-foreground">{report.plate_number}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(report.status)}>
                        {getStatusIcon(report.status)}
                        <span className="ml-1 capitalize">{report.status}</span>
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(report.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedReport(report);
                            setShowDetailDialog(true);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Select
                          value={report.status}
                          onValueChange={(value) => updateReportStatus(report.id, value as any)}
                          disabled={statusUpdatingId === report.id}
                        >
                          <SelectTrigger className="w-[120px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="processing">Processing</SelectItem>
                            <SelectItem value="resolved">Resolved</SelectItem>
                          </SelectContent>
                        </Select>
                        {statusUpdatingId === report.id && (
                          <span className="ml-2 text-xs text-muted-foreground">Updating...</span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            
            {filteredReports.length === 0 && (
              <div className="text-center py-8">
                <Car className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No reports found</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Report Detail Dialog */}
      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Car className="h-5 w-5" />
              <span>Report Details - {selectedReport?.tracking_id}</span>
            </DialogTitle>
            <DialogDescription>
              Complete information about this theft report
            </DialogDescription>
          </DialogHeader>
          
          {selectedReport && (
            <div className="space-y-6">
              {/* Status and Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Status</p>
                  <Badge className={getStatusColor(selectedReport.status)}>
                    {getStatusIcon(selectedReport.status)}
                    <span className="ml-1 capitalize">{selectedReport.status}</span>
                  </Badge>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Submitted</p>
                  <p>{new Date(selectedReport.created_at).toLocaleString()}</p>
                </div>
              </div>

              {/* Reporter Information */}
              <div>
                <h3 className="text-lg font-semibold mb-3">Reporter Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Name</p>
                    <p>{selectedReport.name}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Email</p>
                      <p>{selectedReport.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Phone</p>
                      <p>{selectedReport.phone_number}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Vehicle Information */}
              <div>
                <h3 className="text-lg font-semibold mb-3">Vehicle Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Make/Model</p>
                    <p>{selectedReport.car_name}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Color</p>
                    <p>{selectedReport.car_color}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">License Plate</p>
                    <p className="font-mono">{selectedReport.plate_number}</p>
                  </div>
                </div>
              </div>

              {/* Location and Date */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-start space-x-2">
                  <MapPin className="h-4 w-4 mt-1 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Last Known Location</p>
                    <p>{selectedReport.parking_location}</p>
                  </div>
                </div>
                <div className="flex items-start space-x-2">
                  <Calendar className="h-4 w-4 mt-1 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Date Stolen</p>
                    <p>{new Date(selectedReport.stolen_date).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>

              {/* Vehicle Image */}
              {selectedReport.car_image_url && (
                <div>
                  <h3 className="text-lg font-semibold mb-3 flex items-center space-x-2">
                    <ImageIcon className="h-5 w-5" />
                    <span>Vehicle Image</span>
                  </h3>
                  <img 
                    src={selectedReport.car_image_url} 
                    alt="Stolen vehicle" 
                    className="max-w-md rounded-lg border"
                  />
                </div>
              )}

              {/* Additional Information */}
              {selectedReport.additional_info && (
                <div>
                  <h3 className="text-lg font-semibold mb-3">Additional Information</h3>
                  <p className="bg-muted p-4 rounded-lg">{selectedReport.additional_info}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminDashboard;