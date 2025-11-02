import React from "react";
import { motion } from "framer-motion";

const AboutUs = () => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-pink-50 to-white px-6 py-12">
      {/* Header Section */}
      <motion.div
        className="text-center mb-10"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        <h1 className="text-5xl font-extrabold text-pink-600">
          About <span className="text-gray-800">Empowering Women Entrepreneurs: Idea to Impact</span>
        </h1>
        <p className="text-gray-600 text-lg max-w-3xl mx-auto mt-4">
          Empowering Women Entrepreneurs: Idea to Impact is a platform designed to empower women entrepreneurs by
          connecting them with investors, mentors, and a thriving community —
          helping them grow from idea to impact.
        </p>
      </motion.div>

      {/* Mission, Vision, Values Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
        {[
          {
            title: "Our Mission",
            text: "To provide tools, resources, and opportunities for women entrepreneurs to scale their businesses confidently.",
            image:
              "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=600&q=80",
          },
          {
            title: "Our Vision",
            text: "To be the leading ecosystem bridging opportunities and talented women across industries.",
            image:
              "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=600&q=80",
          },
          {
            title: "Our Values",
            text: "Empowerment, collaboration, and innovation drive everything we do to uplift women globally.",
            image:
              "https://images.unsplash.com/photo-1543269865-cbf427effbad?w=600&q=80",
          },
        ].map((item, index) => (
          <motion.div
            key={index}
            className="bg-white shadow-xl rounded-2xl overflow-hidden hover:shadow-2xl transition duration-300"
            whileHover={{ scale: 1.05 }}
          >
            <img
              src={item.image}
              alt={item.title}
              className="h-48 w-full object-cover"
            />
            <div className="p-6">
              <h2 className="text-xl font-semibold text-pink-600 mb-2">
                {item.title}
              </h2>
              <p className="text-gray-600">{item.text}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default AboutUs;