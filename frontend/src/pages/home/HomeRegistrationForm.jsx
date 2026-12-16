import React, { useState } from "react";
import "./HomeRegistrationForm.css";
import { addRegistrationLead } from "./registrationLeadsStore";

export default function HomeRegistrationForm({ onRegistered }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("male");
  const [religion, setReligion] = useState("");
  const [community, setCommunity] = useState("");
  const [parentRelationship, setParentRelationship] = useState("father");
  const [selectedCollege, setSelectedCollege] = useState("ABC Engineering College");
  const [selectedCourse, setSelectedCourse] = useState("B.E. CSE");

  // Father & Mother & Guardian
  const [fatherName, setFatherName] = useState("");
  const [fatherMobile, setFatherMobile] = useState("");
  const [fatherOccupation, setFatherOccupation] = useState("");
  const [fatherEducation, setFatherEducation] = useState("");
  const [fatherIncome, setFatherIncome] = useState("");

  const [motherName, setMotherName] = useState("");
  const [motherMobile, setMotherMobile] = useState("");
  const [motherOccupation, setMotherOccupation] = useState("");
  const [motherEducation, setMotherEducation] = useState("");
  const [motherIncome, setMotherIncome] = useState("");

  const [guardianName, setGuardianName] = useState("");
  const [guardianRelation, setGuardianRelation] = useState("");
  const [guardianMobile, setGuardianMobile] = useState("");

  // Family & Address
  const [annualFamilyIncome, setAnnualFamilyIncome] = useState("");
  const [totalFamilyMembers, setTotalFamilyMembers] = useState("");
  const [residentialAddress, setResidentialAddress] = useState("");
  const [district, setDistrict] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");

  const [successMsg, setSuccessMsg] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!fullName.trim()) return;

    const studentCode = `ADM-2026-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    const newRecord = {
      id: studentCode,
      studentId: studentCode,
      fullName: fullName.trim(),
      name: fullName.trim(),
      email: email.trim(),
      mobileNumber: mobileNumber.trim(),
      mobile: mobileNumber.trim(),
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth).toISOString() : "",
      gender,
      religion: religion.trim(),
      community: community.trim(),
      parentRelationship,
      college: selectedCollege,
      course: selectedCourse,
      tenth: "-",
      twelfth: "-",
      status: "Pending",
      visibleToRoles: ["superAdmin", "managerAdmin"],
      createdAt: new Date().toISOString(),
      academic: {
        selectedCollege,
        course: selectedCourse,
      },
      educationHistory: [],
      family: {
        father: {
          fullName: fatherName.trim(),
          mobileNumber: fatherMobile.trim(),
          occupation: fatherOccupation.trim(),
          education: fatherEducation.trim(),
          annualIncome: fatherIncome !== "" ? Number(fatherIncome) : undefined,
        },
        mother: {
          fullName: motherName.trim(),
          mobileNumber: motherMobile.trim(),
          occupation: motherOccupation.trim(),
          education: motherEducation.trim(),
          annualIncome: motherIncome !== "" ? Number(motherIncome) : undefined,
        },
        guardian: guardianName.trim()
          ? {
              fullName: guardianName.trim(),
              relationship: guardianRelation.trim(),
              mobileNumber: guardianMobile.trim(),
            }
          : undefined,
        siblings: [],
        annualFamilyIncome:
          annualFamilyIncome !== "" ? Number(annualFamilyIncome) : undefined,
        totalFamilyMembers:
          totalFamilyMembers !== "" ? Number(totalFamilyMembers) : undefined,
        residentialAddress: residentialAddress.trim(),
        district: district.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
      },
    };

    addRegistrationLead(newRecord);
    if (typeof onRegistered === "function") {
      onRegistered(newRecord);
    }

    setSuccessMsg(
      `Registered ${newRecord.fullName} (${newRecord.studentId}). Visible under All Leads & Registration Leads.`
    );

    setFullName("");
    setEmail("");
    setMobileNumber("");
    setDateOfBirth("");
    setReligion("");
    setCommunity("");
    setSelectedCollege("ABC Engineering College");
    setSelectedCourse("B.E. CSE");
    setFatherName("");
    setFatherMobile("");
    setFatherOccupation("");
    setFatherEducation("");
    setFatherIncome("");
    setMotherName("");
    setMotherMobile("");
    setMotherOccupation("");
    setMotherEducation("");
    setMotherIncome("");
    setGuardianName("");
    setGuardianRelation("");
    setGuardianMobile("");
    setAnnualFamilyIncome("");
    setTotalFamilyMembers("");
    setResidentialAddress("");
    setDistrict("");
    setStateName("");
    setPincode("");
  };

  return (
    <form onSubmit={handleSubmit} className="hrf-form">
      <h2 className="hrf-title">Student &amp; Parent Registration</h2>

      {successMsg && <div className="hrf-success-banner">{successMsg}</div>}

      {/* Student Details */}
      <div className="hrf-grid">
        <input
          type="text"
          placeholder="Student Full Name *"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
          className="hrf-control"
        />
        <input
          type="email"
          placeholder="Student Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="hrf-control"
        />
        <input
          type="tel"
          placeholder="Student Mobile"
          value={mobileNumber}
          onChange={(e) => setMobileNumber(e.target.value)}
          className="hrf-control"
        />
        <input
          type="date"
          value={dateOfBirth}
          onChange={(e) => setDateOfBirth(e.target.value)}
          className="hrf-control"
        />
        <select
          value={gender}
          onChange={(e) => setGender(e.target.value)}
          className="hrf-control"
        >
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
        </select>
        <input
          type="text"
          placeholder="Religion"
          value={religion}
          onChange={(e) => setReligion(e.target.value)}
          className="hrf-control"
        />
        <input
          type="text"
          placeholder="Community (BC/MBC/SC/ST/OC)"
          value={community}
          onChange={(e) => setCommunity(e.target.value)}
          className="hrf-control"
        />
        <select
          value={parentRelationship}
          onChange={(e) => setParentRelationship(e.target.value)}
          className="hrf-control"
        >
          <option value="father">Father</option>
          <option value="mother">Mother</option>
          <option value="guardian">Guardian</option>
        </select>
        <input
          type="text"
          placeholder="Preferred College"
          value={selectedCollege}
          onChange={(e) => setSelectedCollege(e.target.value)}
          className="hrf-control"
        />
        <input
          type="text"
          placeholder="Preferred Course"
          value={selectedCourse}
          onChange={(e) => setSelectedCourse(e.target.value)}
          className="hrf-control"
        />
      </div>

      {/* Father Details */}
      <div className="hrf-grid">
        <input
          type="text"
          placeholder="Father Full Name"
          value={fatherName}
          onChange={(e) => setFatherName(e.target.value)}
          className="hrf-control"
        />
        <input
          type="tel"
          placeholder="Father Mobile"
          value={fatherMobile}
          onChange={(e) => setFatherMobile(e.target.value)}
          className="hrf-control"
        />
        <input
          type="text"
          placeholder="Father Occupation"
          value={fatherOccupation}
          onChange={(e) => setFatherOccupation(e.target.value)}
          className="hrf-control"
        />
        <input
          type="text"
          placeholder="Father Education"
          value={fatherEducation}
          onChange={(e) => setFatherEducation(e.target.value)}
          className="hrf-control"
        />
        <input
          type="number"
          placeholder="Father Annual Income"
          value={fatherIncome}
          onChange={(e) => setFatherIncome(e.target.value)}
          className="hrf-control"
        />
      </div>

      {/* Mother Details */}
      <div className="hrf-grid">
        <input
          type="text"
          placeholder="Mother Full Name"
          value={motherName}
          onChange={(e) => setMotherName(e.target.value)}
          className="hrf-control"
        />
        <input
          type="tel"
          placeholder="Mother Mobile"
          value={motherMobile}
          onChange={(e) => setMotherMobile(e.target.value)}
          className="hrf-control"
        />
        <input
          type="text"
          placeholder="Mother Occupation"
          value={motherOccupation}
          onChange={(e) => setMotherOccupation(e.target.value)}
          className="hrf-control"
        />
        <input
          type="text"
          placeholder="Mother Education"
          value={motherEducation}
          onChange={(e) => setMotherEducation(e.target.value)}
          className="hrf-control"
        />
        <input
          type="number"
          placeholder="Mother Annual Income"
          value={motherIncome}
          onChange={(e) => setMotherIncome(e.target.value)}
          className="hrf-control"
        />
      </div>

      {/* Guardian & Family Address */}
      <div className="hrf-grid">
        <input
          type="text"
          placeholder="Guardian Name"
          value={guardianName}
          onChange={(e) => setGuardianName(e.target.value)}
          className="hrf-control"
        />
        <input
          type="text"
          placeholder="Guardian Relationship"
          value={guardianRelation}
          onChange={(e) => setGuardianRelation(e.target.value)}
          className="hrf-control"
        />
        <input
          type="tel"
          placeholder="Guardian Mobile"
          value={guardianMobile}
          onChange={(e) => setGuardianMobile(e.target.value)}
          className="hrf-control"
        />
        <input
          type="number"
          placeholder="Annual Family Income"
          value={annualFamilyIncome}
          onChange={(e) => setAnnualFamilyIncome(e.target.value)}
          className="hrf-control"
        />
        <input
          type="number"
          placeholder="Total Family Members"
          value={totalFamilyMembers}
          onChange={(e) => setTotalFamilyMembers(e.target.value)}
          className="hrf-control"
        />
      </div>

      <div className="hrf-grid">
        <input
          type="text"
          placeholder="Residential Address"
          value={residentialAddress}
          onChange={(e) => setResidentialAddress(e.target.value)}
          className="hrf-control"
        />
        <input
          type="text"
          placeholder="District"
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          className="hrf-control"
        />
        <input
          type="text"
          placeholder="State"
          value={stateName}
          onChange={(e) => setStateName(e.target.value)}
          className="hrf-control"
        />
        <input
          type="text"
          placeholder="Pincode"
          value={pincode}
          onChange={(e) => setPincode(e.target.value)}
          className="hrf-control"
        />
      </div>

      <button type="submit" className="hrf-submit-btn">
        Submit Registration
      </button>
    </form>
  );
}