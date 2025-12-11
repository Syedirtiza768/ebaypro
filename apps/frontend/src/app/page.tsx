import Link from 'next/link';
import { Package, Upload, FileText, List } from 'lucide-react';

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            eBay Listing Generator
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Upload product images and let AI generate SEO-optimized eBay listings automatically
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto mb-12">
          <div className="bg-white rounded-lg shadow-lg p-6 text-center">
            <Upload className="w-12 h-12 text-blue-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Upload Images</h3>
            <p className="text-gray-600">Drag and drop or select product images</p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6 text-center">
            <Package className="w-12 h-12 text-green-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">AI Analysis</h3>
            <p className="text-gray-600">Product identification and categorization</p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6 text-center">
            <List className="w-12 h-12 text-purple-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Review Listings</h3>
            <p className="text-gray-600">Edit and approve generated variations</p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6 text-center">
            <FileText className="w-12 h-12 text-orange-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Export CSV</h3>
            <p className="text-gray-600">Download eBay-ready bulk upload file</p>
          </div>
        </div>

        <div className="text-center space-x-4">
          <Link
            href="/login"
            className="inline-block bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
          >
            Login
          </Link>
          <Link
            href="/register"
            className="inline-block bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold border-2 border-blue-600 hover:bg-blue-50 transition"
          >
            Register
          </Link>
        </div>
      </div>
    </main>
  );
}
