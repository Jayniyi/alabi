import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Upload, Car } from "lucide-react";

const reportSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone_number: z.string().min(10, "Please enter a valid phone number"),
  car_name: z.string().min(2, "Car name/model is required"),
  car_color: z.string().min(2, "Car color is required"),
  plate_number: z.string().min(2, "Plate number is required"),
  parking_location: z.string().min(5, "Please provide the location where the car was parked"),
  stolen_date: z.string().min(1, "Date is required"),
  additional_info: z.string().optional(),
});

type ReportFormData = z.infer<typeof reportSchema>;

export function ReportForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submittedTrackingId, setSubmittedTrackingId] = useState<string | null>(null);

  const form = useForm<ReportFormData>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      name: "",
      email: "",
      phone_number: "",
      car_name: "",
      car_color: "",
      plate_number: "",
      parking_location: "",
      stolen_date: "",
      additional_info: "",
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select an image under 5MB",
          variant: "destructive",
        });
        return;
      }
      setSelectedFile(file);
    }
  };

  const uploadImage = async (file: File): Promise<string | null> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}.${fileExt}`;
    
    const { error } = await supabase.storage
      .from('car-images')
      .upload(fileName, file);

    if (error) {
      console.error('Error uploading image:', error);
      return null;
    }

    const { data } = supabase.storage
      .from('car-images')
      .getPublicUrl(fileName);

    return data.publicUrl;
  };

  const onSubmit = async (data: ReportFormData) => {
    setIsSubmitting(true);
    
    try {
      let carImageUrl = null;
      
      if (selectedFile) {
        carImageUrl = await uploadImage(selectedFile);
        if (!carImageUrl) {
          toast({
            title: "Image upload failed",
            description: "Could not upload the car image. Please try again.",
            variant: "destructive",
          });
          setIsSubmitting(false);
          return;
        }
      }

      const { data: report, error } = await supabase
        .from('reports')
        .insert({
          name: data.name,
          email: data.email,
          phone_number: data.phone_number,
          car_name: data.car_name,
          car_color: data.car_color,
          plate_number: data.plate_number,
          parking_location: data.parking_location,
          stolen_date: data.stolen_date,
          additional_info: data.additional_info || null,
          car_image_url: carImageUrl,
        })
        .select('tracking_id')
        .single();

      if (error) {
        throw error;
      }

      setSubmittedTrackingId(report.tracking_id);
      form.reset();
      setSelectedFile(null);
      
      toast({
        title: "Report submitted successfully!",
        description: `Your tracking ID is: ${report.tracking_id}`,
      });

    } catch (error) {
      console.error('Error submitting report:', error);
      toast({
        title: "Submission failed",
        description: "There was an error submitting your report. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedTrackingId) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="text-center">
          <Car className="h-12 w-12 text-success mx-auto mb-4" />
          <CardTitle className="text-success">Report Submitted!</CardTitle>
          <CardDescription>
            Your theft report has been successfully submitted to the authorities.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <div className="bg-muted p-4 rounded-lg">
            <p className="text-sm font-medium mb-2">Your Tracking ID:</p>
            <p className="text-2xl font-bold text-primary">{submittedTrackingId}</p>
          </div>
          <p className="text-sm text-muted-foreground">
            Save this tracking ID to check the status of your report.
          </p>
          <Button 
            onClick={() => {
              setSubmittedTrackingId(null);
            }}
            className="w-full"
          >
            Submit Another Report
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Personal Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Personal Information</h3>
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter your full name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Address *</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="Enter your email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone_number"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone Number *</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter your phone number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Vehicle Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Vehicle Information</h3>
            <FormField
              control={form.control}
              name="car_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Car Make/Model *</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Toyota Camry 2020" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="car_color"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Car Color *</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Blue, Red, White" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="plate_number"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>License Plate Number *</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter plate number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        {/* Location and Date */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="parking_location"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Last Known Location *</FormLabel>
                <FormControl>
                  <Input placeholder="Where was the car parked?" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="stolen_date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date Stolen *</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Car Image Upload */}
        <div>
          <label className="block text-sm font-medium mb-2">Car Image (Optional)</label>
          <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center">
            <Upload className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-sm text-muted-foreground mb-4">
              Upload a photo of your car (Max 5MB)
            </p>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
              id="car-image"
            />
            <Button type="button" variant="outline" onClick={() => document.getElementById('car-image')?.click()}>
              Choose File
            </Button>
            {selectedFile && (
              <p className="text-sm text-success mt-2">
                Selected: {selectedFile.name}
              </p>
            )}
          </div>
        </div>

        {/* Additional Information */}
        <FormField
          control={form.control}
          name="additional_info"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Additional Information</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Any additional details that might help (circumstances, suspects, etc.)"
                  className="min-h-[100px]"
                  {...field} 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? "Submitting..." : "Submit Report"}
        </Button>
      </form>
    </Form>
  );
}