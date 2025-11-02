// src/pages/Home.js
import React from "react";
import { motion } from "framer-motion";

function Home() {
  return (
    <main className="bg-white flex flex-col items-center justify-center text-center px-6 py-10">
      {/* Animated Title */}
      <motion.h1
        className="text-4xl md:text-5xl font-bold mb-4 drop-shadow bg-gradient-to-r from-pink-600 via-purple-500 to-yellow-400 bg-clip-text text-transparent"
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: "easeOut" }}
      >
        EMPOWERING WOMEN ENTREPRENEURS: IDEA TO IMPACT
      </motion.h1>

      {/* Animated Subtitle */}
      <motion.p
        className="text-xl text-gray-700 max-w-xl mb-10"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 0.5 }}
      >
        Empower women to connect, grow, and thrive through mentorship,
        investment, and community.
      </motion.p>

      {/* Image & Quotes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-7xl mt-6">
        {[
          {
            src: "https://bsmedia.business-standard.com/_media/bs/img/article/2023-01/01/full/1672593172-036.jpg?im=FeatureCrop,size=(826,465)",
            quote: "Behind every successful woman is herself.",
          },
          {
            src: "https://www.womenentrepreneursreview.com/entrepreneur_images/news_images/uvzf13.jpg",
            quote: "She believed she could, so she did.",
          },
          {
            src: "https://img-cdn.publive.online/fit-in/640x430/filters:format(webp)/indianstartupnews/media/media_files/2025/01/06/Ks2oGZyn3gmmnZwAZA84.jpg",
            quote: "Empowered women empower women.",
          },
        ].map((item, index) => (
          <motion.div
            key={index}
            className="bg-white rounded-lg shadow-lg overflow-hidden"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.8 + index * 0.2 }}
            whileHover={{ scale: 1.05 }}
          >
            <img
              src={item.src}
              alt="Startup"
              className="w-full h-48 object-cover"
            />
            <p className="p-4 italic text-pink-600 text-center">{item.quote}</p>
          </motion.div>
        ))}
      </div>
    </main>
  );
}

export default Home;
