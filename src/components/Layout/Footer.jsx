import React from 'react';
import { Link } from 'react-router-dom';
import { Stethoscope, Mail, Phone, MapPin } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center justify-center space-x-2">
          <Stethoscope className="h-8 w-8 text-blue-400" />
          <span className="text-xl font-bold">MedConsult</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
