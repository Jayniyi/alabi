import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ReportForm } from "@/components/ReportForm";
import { TrackReport } from "@/components/TrackReport";
import {  AlertTriangle, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import Logo from "@/assets/logo.png";
const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b shadow-sm">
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
                <h1 className="text-2xl font-bold text-foreground">HALLMARK UNIVERSITY</h1>
                <p className="text-sm text-muted-foreground">Car Theft Reporting System</p>
              </div>
            </div>
            <Button 
              onClick={() => navigate('/admin')} 
              variant="outline"
              className="flex items-center space-x-2"
            >
              <Users className="h-4 w-4" />
              <span>Admin Portal</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-12">
        <div className="container mx-auto px-4 text-center">
          <div className="max-w-3xl mx-auto">
            <AlertTriangle className="h-16 w-16 text-destructive mx-auto mb-6" />
            <h2 className="text-4xl font-bold mb-4">Report Stolen Vehicles</h2>
            <p className="text-xl text-muted-foreground mb-8">
              Help us recover stolen vehicles by reporting incidents quickly and tracking their status in real-time.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="pb-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <Tabs defaultValue="report" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-8">
                <TabsTrigger value="report" className="flex items-center space-x-2">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Report Theft</span>
                </TabsTrigger>
                <TabsTrigger value="track" className="flex items-center space-x-2">
                  <Search className="h-4 w-4" />
                  <span>Track Report</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="report">
                <Card>
                  <CardHeader>
                    <CardTitle>File a Theft Report</CardTitle>
                    <CardDescription>
                      Please provide detailed information about the stolen vehicle. All fields marked with * are required.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ReportForm />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="track">
                <Card>
                  <CardHeader>
                    <CardTitle>Track Your Report</CardTitle>
                    <CardDescription>
                      Enter your tracking ID to check the status of your theft report.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <TrackReport />
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-muted py-8 mt-16">
        <div className="container mx-auto px-4 text-center">
          <p className="text-muted-foreground">
            © 2024 SecureReport. All rights reserved. | Emergency: Call 911
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;