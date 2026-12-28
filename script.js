/*
 * PureGlow — Vanilla JavaScript
 * Built to match the existing HTML files and inline function calls.
 * No frameworks, libraries, HTML edits, or CSS edits required.
 */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    savedItems: "pureglow_saved_items",
    routine: "pureglow_saved_routine",
    reviews: "pureglow_reviews",
    contacts: "pureglow_contact_requests"
  };

  function readStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      console.warn("PureGlow: Could not read saved browser data.", error);
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn("PureGlow: Could not save browser data.", error);
      return false;
    }
  }

  function getElement(id) {
    return document.getElementById(id);
  }

  function showMessage(container, message, isError) {
    if (!container) return;
    container.textContent = message;
    container.setAttribute("role", "status");
    container.style.color = isError ? "#a12626" : "";
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      }[character];
    });
  }

  // Product catalog: skin-type filters and live text search.
  window.filterProducts = function (skinType) {
    const cards = document.querySelectorAll(".product-card");
    const searchInput = getElement("product-search");
    const searchTerm = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const selectedSkin = (skinType || "all").toLowerCase();

    cards.forEach(function (card) {
      const cardSkins = (card.getAttribute("data-skin") || "").toLowerCase();
      const cardText = card.textContent.toLowerCase();
      const matchesSkin = selectedSkin === "all" || cardSkins.split(/\s+/).includes(selectedSkin);
      const matchesSearch = !searchTerm || cardText.includes(searchTerm);
      card.hidden = !(matchesSkin && matchesSearch);
    });
  };

  // Product "Save to Routine" buttons add items to the saved-products list.
  window.addToRoutine = function (productName) {
    if (!productName) return;

    const savedItems = readStorage(STORAGE_KEYS.savedItems, []);
    if (!savedItems.includes(productName)) {
      savedItems.push(productName);
      const saved = writeStorage(STORAGE_KEYS.savedItems, savedItems);
      if (!saved) {
        window.alert("Your browser could not save this item. Please check browser storage settings.");
        return;
      }
      window.alert(productName + " has been saved to your list.");
    } else {
      window.alert(productName + " is already in your saved list.");
    }
    renderSavedItems();
  };

  // Skin quiz: score the six answers and show the highest-scoring skin type.
  window.calculateSkinType = function (event) {
    if (event && typeof event.preventDefault === "function") event.preventDefault();

    const resultBox = getElement("quiz-result");
    const form = event && event.target ? event.target : document.querySelector("form");
    if (!form || !resultBox) return;

    const questions = ["q1", "q2", "q3", "q4", "q5", "q6"];
    const scores = { oily: 0, dry: 0, combination: 0, sensitive: 0 };

    for (const question of questions) {
      const answer = form.querySelector('input[name="' + question + '"]:checked');
      if (!answer) {
        showMessage(resultBox, "Please answer all 6 questions before viewing your result.", true);
        return;
      }
      if (Object.prototype.hasOwnProperty.call(scores, answer.value)) {
        scores[answer.value] += 1;
      }
    }

    const maxScore = Math.max.apply(null, Object.values(scores));
    const winners = Object.keys(scores).filter(function (type) {
      return scores[type] === maxScore;
    });

    let result;
    if (winners.length === 1) {
      result = winners[0];
    } else {
      // In a tie, prefer the answer to the final goal question; otherwise show a balanced result.
      const finalAnswer = form.querySelector('input[name="q6"]:checked');
      result = finalAnswer && winners.includes(finalAnswer.value) ? finalAnswer.value : "combination";
    }

    const recommendations = {
      oily: "Cloud Foam Cleanser, Dewy Glow Niacinamide Serum, Hydro Cloud Gel Cream, and Daily Shield SPF 50.",
      dry: "Oat Milk Gentle Wash, Aqua Plump Hyaluronic Serum, Ceramide Barrier Cream, and Daily Shield SPF 50.",
      combination: "A gentle cleanser, Dewy Glow Niacinamide Serum, Hydro Cloud Gel Cream, and Daily Shield SPF 50.",
      sensitive: "Oat Milk Gentle Wash, Rosewater Calm Toner, Ceramide Barrier Cream, and Daily Shield SPF 50."
    };

    resultBox.innerHTML =
      "<h2>Your Result: " + escapeHTML(result.charAt(0).toUpperCase() + result.slice(1)) + " Skin</h2>" +
      "<p>Your answers suggest that your skin may be " + escapeHTML(result) + ". This is an educational guide, not a medical diagnosis.</p>" +
      "<h3>Suggested products from PureGlow</h3>" +
      "<p>" + escapeHTML(recommendations[result]) + "</p>" +
      '<p><a class="btn" href="routine-builder.html">Build Your Routine</a> ' +
      '<a class="btn btn-light" href="products.html">Browse Products</a></p>';
    resultBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  // Routine builder: save exact select values for AM and PM to localStorage.
  window.saveRoutine = function (event) {
    if (event && typeof event.preventDefault === "function") event.preventDefault();

    const fields = [
      "am-cleanser", "am-toner", "am-serum", "am-moisturizer", "am-spf",
      "pm-cleanser", "pm-toner", "pm-serum", "pm-moisturizer"
    ];
    const routine = {};

    for (const id of fields) {
      const field = getElement(id);
      if (!field) {
        const output = getElement("saved-routine-output");
        showMessage(output, "A routine field is missing from this page. Please reload and try again.", true);
        return;
      }
      routine[id] = field.value;
    }

    routine.savedAt = new Date().toISOString();
    if (!writeStorage(STORAGE_KEYS.routine, routine)) {
      showMessage(getElement("saved-routine-output"), "Could not save your routine in this browser.", true);
      return;
    }

    const output = getElement("saved-routine-output");
    if (output) {
      output.innerHTML =
        "<h2>Routine Saved Successfully!</h2>" +
        "<p><strong>Morning (AM):</strong> " +
        escapeHTML([routine["am-cleanser"], routine["am-toner"], routine["am-serum"], routine["am-moisturizer"], routine["am-spf"]].join(" → ")) +
        "</p><p><strong>Evening (PM):</strong> " +
        escapeHTML([routine["pm-cleanser"], routine["pm-toner"], routine["pm-serum"], routine["pm-moisturizer"]].join(" → ")) +
        '</p><p><a class="btn" href="saved-routine.html">View Saved Routine</a></p>';
      output.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  function renderSavedItems() {
    const list = getElement("saved-items-list");
    if (!list) return;

    const savedItems = readStorage(STORAGE_KEYS.savedItems, []);
    if (!savedItems.length) {
      list.innerHTML = "<p>You have not saved any products yet. Browse the product pages and use Save to Routine.</p>";
      return;
    }

    list.innerHTML = "<ul>" + savedItems.map(function (item, index) {
      return "<li>" + escapeHTML(item) +
        ' <button type="button" class="btn btn-light" data-remove-saved="' + index + '">Remove</button></li>';
    }).join("") + "</ul>";

    list.querySelectorAll("[data-remove-saved]").forEach(function (button) {
      button.addEventListener("click", function () {
        const index = Number(button.getAttribute("data-remove-saved"));
        const items = readStorage(STORAGE_KEYS.savedItems, []);
        items.splice(index, 1);
        writeStorage(STORAGE_KEYS.savedItems, items);
        renderSavedItems();
      });
    });
  }

  function renderSavedRoutine() {
    const summary = getElement("saved-routine-summary");
    if (!summary) return;

    const routine = readStorage(STORAGE_KEYS.routine, null);
    if (!routine) {
      summary.innerHTML = '<p>No routine saved yet. <a href="routine-builder.html">Create your AM/PM routine</a>.</p>';
      return;
    }

    const am = ["am-cleanser", "am-toner", "am-serum", "am-moisturizer", "am-spf"];
    const pm = ["pm-cleanser", "pm-toner", "pm-serum", "pm-moisturizer"];
    function makeList(ids) {
      return "<ol>" + ids.map(function (id) {
        return "<li>" + escapeHTML(routine[id] || "Not selected") + "</li>";
      }).join("") + "</ol>";
    }

    summary.innerHTML = "<h3>Morning (AM)</h3>" + makeList(am) +
      "<h3>Evening (PM)</h3>" + makeList(pm);
  }

  window.clearSavedItems = function () {
    if (!window.confirm("Are you sure you want to clear all saved products?")) return;
    writeStorage(STORAGE_KEYS.savedItems, []);
    renderSavedItems();
  };

  // Searchable ingredients encyclopedia.
  window.filterIngredients = function () {
    const input = getElement("ingredient-search");
    if (!input) return;
    const term = input.value.trim().toLowerCase();
    document.querySelectorAll(".ingredient-card").forEach(function (card) {
      card.hidden = !card.textContent.toLowerCase().includes(term);
    });
  };

  // FAQ and myths/facts show-hide controls.
  window.toggleFaq = function (id) {
    const panel = getElement(id);
    if (!panel) return;
    const isHidden = window.getComputedStyle(panel).display === "none";
    panel.style.display = isHidden ? "block" : "none";
    document.querySelectorAll("button[onclick]").forEach(function (button) {
      if (button.getAttribute("onclick") === "toggleFaq('" + id + "')") {
        button.setAttribute("aria-expanded", String(isHidden));
      }
    });
  };

  window.toggleFact = function (id) {
    const panel = getElement(id);
    if (!panel) return;
    const isHidden = window.getComputedStyle(panel).display === "none";
    panel.style.display = isHidden ? "block" : "none";
    document.querySelectorAll("button[onclick]").forEach(function (button) {
      if (button.getAttribute("onclick") === "toggleFact('" + id + "')") {
        button.setAttribute("aria-expanded", String(isHidden));
      }
    });
  };

  // Reviews: filter existing cards and append submitted reviews.
  window.filterReviews = function (skinType) {
    const selectedSkin = (skinType || "all").toLowerCase();
    document.querySelectorAll("#reviews-list .review-card").forEach(function (card) {
      const cardSkin = (card.getAttribute("data-skin") || "").toLowerCase();
      card.hidden = selectedSkin !== "all" && cardSkin !== selectedSkin;
    });
  };

  function renderStoredReviews() {
    const list = getElement("reviews-list");
    if (!list) return;
    const reviews = readStorage(STORAGE_KEYS.reviews, []);
    reviews.forEach(function (review) {
      if (list.querySelector('[data-user-review-id="' + review.id + '"]')) return;
      const article = document.createElement("article");
      article.className = "review-card";
      article.setAttribute("data-skin", review.skin);
      article.setAttribute("data-user-review-id", review.id);
      article.innerHTML =
        '<div class="stars">' + "★".repeat(review.rating) + "☆".repeat(5 - review.rating) +
        " (" + review.rating + "/5)</div>" +
        "<h3>" + escapeHTML(review.name) + ' <span class="tag">' + escapeHTML(review.skin) + "</span></h3>" +
        "<p>" + escapeHTML(review.comment) + "</p>";
      list.appendChild(article);
    });
  }

  window.addReview = function (event) {
    if (event && typeof event.preventDefault === "function") event.preventDefault();

    const nameField = getElement("rev-name");
    const skinField = getElement("rev-skin");
    const ratingField = getElement("rev-rating");
    const commentField = getElement("rev-comment");
    const form = event && event.target ? event.target : null;

    if (!nameField || !skinField || !ratingField || !commentField) return;
    if (form && !form.reportValidity()) return;

    const name = nameField.value.trim();
    const comment = commentField.value.trim();
    const skin = skinField.value;
    const rating = Number(ratingField.value);

    if (!name || !comment || !["oily", "dry", "sensitive"].includes(skin) || ![3, 4, 5].includes(rating)) {
      window.alert("Please complete all review fields with valid values.");
      return;
    }

    const reviews = readStorage(STORAGE_KEYS.reviews, []);
    reviews.push({
      id: "review-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),
      name: name,
      skin: skin,
      rating: rating,
      comment: comment,
      createdAt: new Date().toISOString()
    });

    if (!writeStorage(STORAGE_KEYS.reviews, reviews)) {
      window.alert("Your browser could not save this review.");
      return;
    }

    renderStoredReviews();
    form.reset();
    window.alert("Thank you! Your review has been added and saved in this browser.");
  };

  // Contact form: client-side validation and local confirmation only.
  // No server or email service exists in this front-end-only project.
  window.submitContactForm = function (event) {
    if (event && typeof event.preventDefault === "function") event.preventDefault();

    const form = event && event.target ? event.target : null;
    const name = getElement("c-name");
    const email = getElement("c-email");
    const concern = getElement("c-concern");
    const message = getElement("c-message");
    const feedback = getElement("contact-feedback");

    if (!name || !email || !concern || !message || !feedback) return;
    if (form && !form.reportValidity()) return;

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email.value.trim())) {
      showMessage(feedback, "Please enter a valid email address.", true);
      email.focus();
      return;
    }

    const requests = readStorage(STORAGE_KEYS.contacts, []);
    requests.push({
      name: name.value.trim(),
      email: email.value.trim(),
      concern: concern.value,
      message: message.value.trim(),
      createdAt: new Date().toISOString()
    });

    if (!writeStorage(STORAGE_KEYS.contacts, requests)) {
      showMessage(feedback, "Your browser could not save this request. Please try again.", true);
      return;
    }

    showMessage(
      feedback,
      "Thank you, " + name.value.trim() + "! Your request has been recorded in this browser. This demo website does not send emails or submit to an online server.",
      false
    );
    if (form) form.reset();
  };

  // Restore browser-saved content whenever the Saved Routine page opens.
  document.addEventListener("DOMContentLoaded", function () {
    renderSavedItems();
    renderSavedRoutine();
    renderStoredReviews();

    const productSearch = getElement("product-search");
    if (productSearch) {
      productSearch.addEventListener("input", function () {
        window.filterProducts("all");
      });
    }

    const ingredientSearch = getElement("ingredient-search");
    if (ingredientSearch) {
      ingredientSearch.addEventListener("input", window.filterIngredients);
    }
  });

  // Script is loaded at the end of the supplied pages; run initial render if DOM is ready.
  if (document.readyState !== "loading") {
    renderSavedItems();
    renderSavedRoutine();
    renderStoredReviews();
  }
})();
